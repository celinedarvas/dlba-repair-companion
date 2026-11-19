import {test} from 'node:test';
import assert from 'node:assert/strict';
import {photoHelp} from '../lib/photo-help.mjs';
const valid={trade:'Electrical',context:'An outlet in my living room is damaged.',image:'data:image/jpeg;base64,/9j/'};
const testKey='example-test-key-never-real-123';
const env={AI_API_KEY:testKey};
const req=(body=valid,origin='https://home.test',path='/api/photo-help')=>new Request('https://home.test'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
const output={choices:[{finish_reason:'stop',message:{content:'1. I noticed a damaged outlet.'}}]};
test('status exposes readiness without exposing the server secret',async()=>{
 for(const config of [{},env]){const r=await photoHelp(new Request('https://home.test/api/photo-help/status'),config);assert.deepEqual(await r.json(),{configured:Boolean(config.AI_API_KEY),provider:'umgpt'});assert.equal(r.headers.get('Cache-Control'),'no-store');}
});
test('missing server key disables analysis, even if a visitor supplies a key',async()=>{
 assert.equal((await photoHelp(req(),{})).status,503);
 let calls=0;const r=await photoHelp(req({...valid,toolkitApiKey:testKey}),{},async()=>{calls++;return Response.json(output)});assert.equal(r.status,400);assert.equal(calls,0);
});
test('rejects foreign origins and unsupported photos',async()=>{
 assert.equal((await photoHelp(req(valid,'https://other.test'),env)).status,403);
 assert.equal((await photoHelp(req({...valid,image:'https://somewhere.test/photo'}),env)).status,400);
});
test('server key stays in upstream header; photo and context use the expected format',async()=>{
 let payload;const r=await photoHelp(req(),env,async(url,opts)=>{assert.equal(url,'https://api.toolkit.umgpt.umich.edu/v1/chat/completions');assert.ok(!url.includes(testKey));payload=JSON.parse(opts.body);assert.equal(opts.headers.Authorization,`Bearer ${testKey}`);return Response.json(output)});
 assert.equal(r.status,200);assert.equal(payload.model,'gpt-4.1-mini');assert.equal(payload.messages[1].content[1].image_url.url,valid.image);assert.ok(payload.messages[1].content[0].text.includes(valid.context));assert.ok(!JSON.stringify(payload).includes(testKey));assert.deepEqual(await r.json(),{text:'1. I noticed a damaged outlet.',provider:'umgpt'});
});
test('legacy server-only alias still works',async()=>{
 const r=await photoHelp(req(),{UMGPT_API_KEY:testKey},async(url,opts)=>{assert.equal(opts.headers.Authorization,`Bearer ${testKey}`);return Response.json(output)});assert.equal(r.status,200);
});
test('quota and access errors never expose provider details or retry',async()=>{
 for(const [status,code] of [[401,'invalid_key'],[403,'provider_access'],[404,'model_unavailable'],[429,'quota_exceeded']]){
 let calls=0;const r=await photoHelp(req(),env,async()=>{calls++;return new Response(testKey,{status})});const d=await r.json();assert.equal(d.code,code);assert.ok(!JSON.stringify(d).includes(testKey));assert.equal(calls,1);
 }
});
test('incomplete and failed responses never appear as completed drafts or expose secrets',async()=>{
 for(const data of [{}, {choices:[{finish_reason:'length',message:{content:'incomplete'}}]}])assert.equal((await photoHelp(req(),env,async()=>Response.json(data))).status,502);
 const r=await photoHelp(req(),env,async()=>{throw Error(testKey)});assert.equal(r.status,502);assert.ok(!JSON.stringify(await r.json()).includes(testKey));
});
test('visitor key-testing endpoint is removed',async()=>{
 let calls=0;const r=await photoHelp(req({},'https://home.test','/api/photo-help/check-key'),env,async()=>{calls++;return Response.json(output)});assert.equal(r.status,404);assert.equal(calls,0);
});
