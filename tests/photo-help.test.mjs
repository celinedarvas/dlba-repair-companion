import {test} from 'node:test';
import assert from 'node:assert/strict';
import {photoHelp} from '../lib/photo-help.mjs';
const valid={trade:'Electrical',context:'An outlet in my living room is damaged.',image:'data:image/jpeg;base64,/9j/'};
const testKey='example-test-key-never-real-123';
const req=(body=valid,origin='https://home.test')=>new Request('https://home.test/api/photo-help',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
const output={candidates:[{finishReason:'STOP',content:{parts:[{text:'1. I noticed a damaged outlet.'}]}}]};
test('status reveals configuration only',async()=>{const r=await photoHelp(new Request('https://home.test/api/photo-help/status'),{});assert.deepEqual(await r.json(),{configured:false,provider:'gemini'});assert.equal(r.headers.get('Cache-Control'),'no-store')});
test('missing key is explicit, never a fake analysis',async()=>{const r=await photoHelp(req(),{});assert.equal(r.status,503);assert.equal((await r.json()).code,'not_configured')});
test('rejects foreign origins, unsupported photos, and invalid secrets',async()=>{assert.equal((await photoHelp(req(valid,'https://other.test'),{})).status,403);assert.equal((await photoHelp(req({...valid,image:'https://somewhere.test/photo'}),{})).status,400);assert.equal((await photoHelp(req({...valid,geminiApiKey:'invalid\nheader'}),{})).status,400)});
test('session key goes in Gemini header, never URL or response; image and context go in correct parts',async()=>{let payload;const r=await photoHelp(req({...valid,geminiApiKey:testKey}),{},async(url,opts)=>{assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');assert.ok(!url.includes(testKey));payload=JSON.parse(opts.body);assert.equal(opts.headers['x-goog-api-key'],testKey);return Response.json(output)});assert.equal(r.status,200);assert.equal(payload.contents[0].parts[1].inline_data.data,'/9j/');assert.equal(payload.contents[0].parts[1].inline_data.mime_type,'image/jpeg');assert.ok(payload.contents[0].parts[0].text.includes(valid.context));assert.deepEqual(await r.json(),{text:'1. I noticed a damaged outlet.',provider:'gemini'})});
test('server secret works without session key',async()=>{const r=await photoHelp(req(),{GEMINI_API_KEY:testKey},async(url,opts)=>{assert.equal(opts.headers['x-goog-api-key'],testKey);return Response.json(output)});assert.equal(r.status,200)});
test('quota does not retry or fall back to paid provider',async()=>{let calls=0;const r=await photoHelp(req({...valid,geminiApiKey:testKey}),{},async()=>{calls++;return new Response('private provider details',{status:429})});assert.equal(r.status,429);assert.equal(calls,1);const d=await r.json();assert.equal(d.code,'quota_exceeded');assert.ok(!JSON.stringify(d).includes('private provider details'))});
test('blocked or incomplete model responses are not shown as completed descriptions',async()=>{for(const data of [{promptFeedback:{blockReason:'SAFETY'}},{candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'incomplete'}]}}]}]){const r=await photoHelp(req({...valid,geminiApiKey:testKey}),{},async()=>Response.json(data));assert.equal(r.status,502)}});
test('provider failures never expose key',async()=>{const r=await photoHelp(req({...valid,geminiApiKey:testKey}),{},async()=>{throw Error(testKey)});assert.equal(r.status,502);assert.ok(!JSON.stringify(await r.json()).includes(testKey))});

test('new authorization key formats and longer keys pass through unchanged',async()=>{
 for(const key of ['AQ.'+'synthetic-format-test_'.repeat(8)+'=/+', 'AQ.'+'x'.repeat(700)]){
  const r=await photoHelp(req({...valid,geminiApiKey:key}),{},async(url,opts)=>{assert.equal(opts.headers['x-goog-api-key'],key);return Response.json(output)});
  assert.equal(r.status,200);assert.ok(!JSON.stringify(await r.json()).includes(key));
 }
});
test('empty, control-character, whitespace, and oversized keys are rejected before Google',async()=>{
 for(const key of ['', 'test key', 'test\r\nheader', 'AQ.'+'x'.repeat(4096)]){
  let calls=0;const r=await photoHelp(req({...valid,geminiApiKey:key}),{},async()=>{calls++;return Response.json(output)});
  assert.equal(r.status,400);assert.equal(calls,0);
 }
});
