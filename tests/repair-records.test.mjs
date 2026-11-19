import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {repairRecords} from '../lib/repair-records.mjs';
const id='11111111-1111-4111-8111-111111111111';
const photo='electrical_22222222-2222-4222-8222-222222222222.jpg';
const record={id,name:'Living room outlet',trade:'Electrical',notes:'The cover is broken.',message:'Please inspect this outlet.',photoIds:[photo],versions:[]};
function setup(){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0002_last_shape.sql',import.meta.url),'utf8'));
 return {db,env:{DB:{prepare(sql){return {bind(...args){const statement=db.prepare(sql);return {async first(){return statement.get(...args)||null;},async all(){return {results:statement.all(...args)};},async run(){const result=statement.run(...args);return {meta:{changes:Number(result.changes)}};}};}};}}}};
}
function request(method='GET',body,owner='owner-one',origin='https://home.test',suffix=''){
 return new Request('https://home.test/api/repair-records'+suffix,{method,headers:{'oai-authenticated-user-id':owner,'oai-authenticated-user-email':owner?'owner@example.test':'',origin,'content-type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{})});
}
test('repair name, description, message and all photo IDs persist as one account record',async()=>{
 const {env}=setup();const result=await repairRecords(request('POST',record),env);assert.equal(result.status,201);
 const saved=(await result.json()).repair;assert.equal(saved.name,record.name);assert.equal(saved.notes,record.notes);assert.equal(saved.message,record.message);assert.deepEqual(saved.photoIds,[photo]);assert.equal(saved.storage,'account');
 const reloaded=await repairRecords(request(),env);assert.equal(reloaded.headers.get('Cache-Control'),'private, no-store');assert.deepEqual((await reloaded.json()).repairs,[saved]);
});
test('records are scoped to the signed-in account, including colliding IDs',async()=>{
 const {env}=setup();assert.equal((await repairRecords(request('GET',undefined,''),env)).status,401);
 await repairRecords(request('POST',record),env);
 assert.deepEqual((await (await repairRecords(request('GET',undefined,'owner-two'),env)).json()).repairs,[]);
 await repairRecords(request('POST',{...record,name:'Other account repair'},'owner-two'),env);
 assert.equal((await (await repairRecords(request(),env)).json()).repairs[0].name,record.name);
});
test('cross-origin writes and invalid attachments are rejected without changing records',async()=>{
 const {env}=setup();assert.equal((await repairRecords(request('POST',record,'owner-one','https://attacker.test'),env)).status,403);
 for(const invalid of [{...record,name:''},{...record,id:'wrong'},{...record,photoIds:['https://attacker.test/photo']},{...record,photoIds:Array(11).fill(photo)},{...record,message:'x'.repeat(12001)}])assert.equal((await repairRecords(request('POST',invalid),env)).status,400);
 assert.deepEqual((await (await repairRecords(request(),env)).json()).repairs,[]);
});
test('quote versions join the same repair without losing call details or photos',async()=>{
 const {env}=setup();await repairRecords(request('POST',record),env);
 const quote={text:'Replace outlet. Total: $120',title:'First quote'};
 const added=await repairRecords(request('POST',{...record,quote},'owner-one','https://home.test','/quotes'),env);assert.equal(added.status,201);
 const saved=(await added.json()).repair;assert.equal(saved.versions.length,1);assert.equal(saved.notes,record.notes);assert.deepEqual(saved.photoIds,[photo]);
 const edited=await repairRecords(request('POST',{...record,name:'Updated repair name',message:'Updated message',photoIds:[]}),env);const updated=(await edited.json()).repair;assert.equal(updated.versions.length,1);assert.equal(updated.name,'Updated repair name');assert.deepEqual(updated.photoIds,[]);
 assert.equal((await repairRecords(request('POST',{...record,quote},'owner-one','https://home.test','/quotes'),env)).status,409);
});
test('older browser repairs and quote versions can be copied without changing IDs',async()=>{
 const {env}=setup();const legacy={...record,versions:[{title:'Old quote',text:'Previous quote',added:'2026-10-01T00:00:00.000Z'}]};
 const result=await repairRecords(request('POST',legacy),env);const saved=(await result.json()).repair;assert.equal(saved.id,id);assert.deepEqual(saved.versions,legacy.versions);
});
test('storage failure reports failure rather than a saved record',async()=>{
 const env={DB:{prepare(){throw Error('database details must not be exposed');}}};const result=await repairRecords(request('POST',record),env);assert.equal(result.status,503);const text=await result.text();assert.ok(!text.includes('database details'));assert.ok(!text.includes('"repair":'));
});
