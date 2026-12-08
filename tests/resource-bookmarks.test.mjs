import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerPlan} from '../lib/owner-plan.mjs';
import {sampleHousePlan} from '../lib/house-plan.mjs';
function storage(plan){
 const records=new Map([['owner-one',structuredClone(plan)]]);
 return {records,DB:{prepare(sql){return {bind(...args){return {async first(){return records.has(args[0])?{plan:JSON.stringify(records.get(args[0]))}:null},async run(){records.set(args[0],JSON.parse(args[1]));return {success:true}}}}}}}};
}
function request(body,{owner='owner-one',origin='https://example.test'}={}){return new Request('https://example.test/api/owner-plan',{method:'PATCH',headers:{'content-type':'application/json',origin,...(owner?{'oai-authenticated-user-id':owner,'oai-authenticated-user-email':'owner@example.test'}:{})},body:JSON.stringify(body)});}
test('bookmark changes preserve saved budget and are scoped to the signed-in account',async()=>{
 const original={...sampleHousePlan(),available:27000,buffer:20};const env=storage(original);
 const response=await ownerPlan(request({savedResources:['Detroit Training Center']}),env);
 assert.equal(response.status,200);
 assert.deepEqual(env.records.get('owner-one'),{...original,savedResources:['Detroit Training Center']});
 const second=await ownerPlan(request({savedResources:['Focus: HOPE']},{owner:'owner-two'}),env);
 assert.equal(second.status,200);
 assert.deepEqual(env.records.get('owner-one').savedResources,['Detroit Training Center']);
 assert.deepEqual(env.records.get('owner-two').savedResources,['Focus: HOPE']);
});
test('resource-only saving refuses unauthenticated, cross-origin and budget-changing payloads',async()=>{
 const original=sampleHousePlan(),env=storage(original);
 assert.equal((await ownerPlan(request({savedResources:[]},{owner:''}),env)).status,401);
 assert.equal((await ownerPlan(request({savedResources:[]},{origin:'https://other.test'}),env)).status,403);
 assert.equal((await ownerPlan(request({savedResources:[],available:1}),env)).status,400);
 assert.deepEqual(env.records.get('owner-one'),original);
});
