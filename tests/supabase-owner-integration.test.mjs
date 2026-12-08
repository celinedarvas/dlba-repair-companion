import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerStorage} from '../lib/owner-storage.mjs';
import {repairCosts,validCost,costResearchSummary} from '../lib/repair-costs.mjs';
const id='11111111-1111-4111-8111-111111111111';
const cost={id,repairId:'roof',repairName:'Roofing',category:'General',amount:200,completedOn:'2026-01-01',shareWithResearch:false};
function req(method='GET',body,owner='owner-a'){return new Request('https://hub.test/api/repair-costs',{method,headers:{'oai-authenticated-user-id':owner,'oai-authenticated-user-email':owner?'owner@test.invalid':'',origin:'https://hub.test','content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}
function mockData(){const tables={owner_plans:[],repair_records:[],repair_cost_reports:[]};const calls=[];async function data(table,query={},options={}){calls.push({table,query,options});if(table==='shared_repair_cost_summary')return [];
 const rows=tables[table];const matches=row=>Object.entries(query).every(([key,v])=>!String(v).startsWith('eq.')||row[key]===String(v).slice(3));
 if(!options.method||options.method==='GET')return structuredClone(rows.filter(matches));
 if(options.method==='POST'){const body=structuredClone(options.body);const at=rows.findIndex(r=>r.owner_id===body.owner_id&&(table==='owner_plans'||r.id===body.id));if(at<0)rows.push(body);else if(!options.prefer?.includes('ignore-duplicates'))rows[at]=body;return [structuredClone(body)];}
 if(options.method==='PATCH'){const found=rows.filter(matches);for(const row of found)Object.assign(row,options.body);return structuredClone(found);}
 }
 return {tables,calls,data};}
test('a legacy plan is copied without changing its scope or overwriting a newer cloud save',async()=>{
 const mock=mockData();const old={plan:JSON.stringify({available:15000}),updated:'2026-01-01T00:00:00Z'};
 const legacy={prepare:()=>({bind:owner=>({first:async()=>{assert.equal(owner,'owner-a');return old;}})})};
 const store=ownerStorage(mock.data,'owner-a',legacy);assert.deepEqual((await store.getPlan()).plan,{available:15000});
 await store.savePlan({available:20000},'2026-02-01T00:00:00Z');assert.equal((await store.getPlan()).plan.available,20000);
 assert.equal(mock.tables.owner_plans.length,1);assert.equal(mock.tables.owner_plans[0].owner_id,'owner-a');
});
test('costs are private by default and owner ids cannot be injected by the client',async()=>{
 const mock=mockData();assert.equal((await repairCosts(req('POST',{...cost,owner_id:'owner-b'}),mock.data)).status,201);
 assert.equal(mock.tables.repair_cost_reports[0].owner_id,'owner-a');assert.equal(mock.tables.repair_cost_reports[0].share_with_research,false);assert.equal(mock.tables.repair_cost_reports[0].consented_at,null);
 const other=await (await repairCosts(req('GET',null,'owner-b'),mock.data)).json();assert.equal(other.records.length,0);
});
test('sharing requires an explicit choice and can be withdrawn without deleting the private cost',async()=>{
 const mock=mockData();await repairCosts(req('POST',cost),mock.data);
 assert.equal((await repairCosts(req('PATCH',{id,shareWithResearch:true}),mock.data)).status,200);assert.ok(mock.tables.repair_cost_reports[0].consented_at);
 assert.equal((await repairCosts(req('PATCH',{id,shareWithResearch:false}),mock.data)).status,200);assert.equal(mock.tables.repair_cost_reports[0].consented_at,null);assert.equal(mock.tables.repair_cost_reports.length,1);
 assert.equal((await repairCosts(req('PATCH',{id,shareWithResearch:true},'owner-b'),mock.data)).status,404);
});
test('unauthenticated writes and invalid or future paid costs are rejected',async()=>{
 const mock=mockData();assert.equal((await repairCosts(req('POST',cost,''),mock.data)).status,401);assert.equal(mock.calls.length,0);
 for(const patch of [{amount:-1},{amount:Infinity},{amount:1.234},{completedOn:'2099-01-01'},{completedOn:'2026-02-30'},{shareWithResearch:'yes'}])assert.equal(validCost({...cost,...patch}),false);
 assert.equal(validCost(cost),true);
});
test('research endpoint queries only the protected aggregate view',async()=>{
 const mock=mockData();const response=await costResearchSummary(req(),mock.data);assert.equal(response.status,200);assert.equal(mock.calls[0].table,'shared_repair_cost_summary');assert.doesNotMatch(mock.calls[0].query.select,/owner_id|repair_name|notes|address/);
});
