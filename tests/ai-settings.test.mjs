import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {aiSettings} from '../lib/ai-settings.mjs';
import {readAiKey, saveAiKey} from '../lib/ai-credentials.mjs';
import {photoHelp} from '../lib/photo-help.mjs';

const key='synthetic-toolkit-key-only-for-tests';
const owner='owner@example.test';
function config(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('../drizzle/0001_lazy_ink.sql',import.meta.url),'utf8'));
 return {db,env:{AI_SETUP_OWNER_EMAIL:owner,AI_CREDENTIAL_ENCRYPTION_KEY:Buffer.alloc(32,7).toString('base64'),DB:{prepare(sql){return {bind(...args){return {async first(){return db.prepare(sql).get(...args)||null;},async run(){return db.prepare(sql).run(...args);}};}};}}}};
}
function request(method='GET',body,path='/api/ai-settings',email=owner,origin='https://home.test'){
 return new Request('https://home.test'+path,{method,headers:{'oai-authenticated-user-id':'signed-user','oai-authenticated-user-email':email,origin,'content-type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{})});
}
const accepted=()=>Response.json({choices:[{finish_reason:'stop',message:{content:'OK'}}]});

test('owner page is private, has strict CSP and no key in rendered HTML',async()=>{
 const {env}=config();
 const r=await aiSettings(request('GET',undefined,'/settings/ai'),env);
 assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');
 assert.ok(r.headers.get('Content-Security-Policy').includes("frame-ancestors 'none'"));
 const html=await r.text();assert.ok(html.includes('type="password"'));assert.ok(!html.includes(key));assert.ok(!html.includes('localStorage'));assert.ok(!html.includes('sessionStorage'));
});

test('anonymous and non-owner visitors cannot read, save or delete credentials',async()=>{
 const {env}=config();
 for(const method of ['GET','POST','DELETE']){
  for(const identity of ['other@example.test','']){
   let calls=0;const r=await aiSettings(request(method,method==='POST'?{key}:undefined,'/api/ai-settings',identity),env,async()=>{calls++;return accepted()});
   assert.equal(r.status,403);assert.equal(calls,0);
  }
 }
 const r=await aiSettings(new Request('https://home.test/api/ai-settings',{headers:{'oai-authenticated-user-email':owner}}),env);assert.equal(r.status,403);
 assert.equal((await aiSettings(request('GET',undefined,'/settings/ai','other@example.test'),env)).status,403);
});

test('cross-origin writes fail before provider access or storage changes',async()=>{
 const {env}=config();
 for(const method of ['POST','DELETE']){
  let calls=0;const r=await aiSettings(request(method,method==='POST'?{key}:undefined,'/api/ai-settings',owner,'https://attacker.test'),env,async()=>{calls++;return accepted()});assert.equal(r.status,403);assert.equal(calls,0);
 }
 assert.equal(await readAiKey(env),null);
});

test('save validates actual model access and stores only authenticated ciphertext',async()=>{
 const {env,db}=config();let calls=0;
 const r=await aiSettings(request('POST',{key}),env,async(url,opts)=>{calls++;assert.equal(url,'https://api.toolkit.umgpt.umich.edu/v1/chat/completions');assert.equal(opts.headers.Authorization,'Bearer '+key);const body=JSON.parse(opts.body);assert.equal(body.model,'gpt-4.1-mini');assert.equal(body.max_tokens,8);assert.ok(!opts.body.includes(key));return accepted();});
 assert.equal(r.status,200);assert.equal(calls,1);assert.deepEqual(await r.json(),{configured:true,saved:true});
 const stored=db.prepare('SELECT * FROM ai_credentials').get();assert.ok(stored.ciphertext);assert.ok(stored.iv);assert.ok(!JSON.stringify(stored).includes(key));assert.equal(await readAiKey(env),key);
 const status=await aiSettings(request(),env);const text=await status.text();assert.ok(!text.includes(key));assert.equal(JSON.parse(text).configured,true);
 const photoStatus=await photoHelp(new Request('https://home.test/api/photo-help/status'),env);assert.deepEqual(await photoStatus.json(),{configured:true,provider:'umgpt'});
});

test('saved key works after a new request and is used for photo analysis',async()=>{
 const {env}=config();await saveAiKey(env,key);
 const input={trade:'Electrical',context:'An outlet is damaged',image:'data:image/jpeg;base64,/9j/'};
 const r=await photoHelp(request('POST',input,'/api/photo-help'),{...env},async(url,opts)=>{assert.equal(opts.headers.Authorization,'Bearer '+key);return Response.json({choices:[{finish_reason:'stop',message:{content:'Editable draft'}}]});});
 assert.deepEqual(await r.json(),{text:'Editable draft',provider:'umgpt'});
});

test('failed validation leaves existing connection unchanged and never exposes provider details',async()=>{
 const {env}=config();await saveAiKey(env,'previous-valid-key');
 for(const status of [401,403,429,500]){
  const r=await aiSettings(request('POST',{key}),env,async()=>new Response(key,{status}));assert.notEqual(r.status,200);assert.ok(!(await r.text()).includes(key));assert.equal(await readAiKey(env),'previous-valid-key');
 }
 const failed=await aiSettings(request('POST',{key}),env,async()=>{throw Error(key)});assert.equal(failed.status,502);assert.ok(!(await failed.text()).includes(key));
});

test('replacement uses a new IV, and deletion removes the saved credential',async()=>{
 const {env,db}=config();await saveAiKey(env,key);const first=db.prepare('SELECT * FROM ai_credentials').get();
 const r=await aiSettings(request('POST',{key:'replacement-key'}),env,accepted);assert.equal(r.status,200);const second=db.prepare('SELECT * FROM ai_credentials').get();assert.notEqual(first.iv,second.iv);assert.notEqual(first.ciphertext,second.ciphertext);assert.equal(await readAiKey(env),'replacement-key');
 const deleted=await aiSettings(request('DELETE'),env);assert.deepEqual(await deleted.json(),{configured:false,saved:false});assert.equal(await readAiKey(env),null);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ai_credentials').get().n,0);
});

test('tampered data or incorrect wrapping keys fail closed',async()=>{
 const {env,db}=config();await saveAiKey(env,key);
 await assert.rejects(readAiKey({...env,AI_CREDENTIAL_ENCRYPTION_KEY:Buffer.alloc(32,8).toString('base64')}));
 db.prepare('UPDATE ai_credentials SET ciphertext = ?').run(Buffer.alloc(32,0).toString('base64'));
 await assert.rejects(readAiKey(env));
 const status=await photoHelp(new Request('https://home.test/api/photo-help/status'),env);assert.equal((await status.json()).configured,false);
});

test('invalid input and missing storage never call Toolkit',async()=>{
 const {env}=config();
 for(const body of [{key:''},{key:'a b'},{key:'x'.repeat(4097)},null]){
  let calls=0;const r=await aiSettings(request('POST',body),env,async()=>{calls++;return accepted();});assert.equal(r.status,400);assert.equal(calls,0);
 }
 assert.equal((await aiSettings(request(),{...env,AI_CREDENTIAL_ENCRYPTION_KEY:undefined})).status,503);
});
