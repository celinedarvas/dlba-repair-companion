import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quoteScan} from '../lib/quote-scan.mjs';
const key='synthetic-scan-key';
const request=(type='image/jpeg',origin='https://home.test')=>{const form=new FormData();form.append('file',new Blob([new Uint8Array([255,216,255])],{type}),'quote.jpg');return new Request('https://home.test/api/quote-scan',{method:'POST',headers:{origin},body:form});};
test('scans use the saved backend key and send image pages to Toolkit',async()=>{
 const r=await quoteScan(request(),{AI_API_KEY:key},async(url,opts)=>{assert.equal(url,'https://api.toolkit.umgpt.umich.edu/v1/chat/completions');assert.equal(opts.headers.Authorization,'Bearer '+key);const body=JSON.parse(opts.body);assert.ok(body.messages[1].content[1].image_url.url.startsWith('data:image/jpeg;base64,'));return Response.json({choices:[{finish_reason:'stop',message:{content:'CONTRACTOR\nTotal $500'}}]});});assert.deepEqual(await r.json(),{text:'CONTRACTOR\nTotal $500'});
});
test('unsupported files, cross-origin requests and missing backend keys are rejected',async()=>{
 let calls=0;const provider=async()=>{calls++;throw Error('must not call');};assert.equal((await quoteScan(request('application/pdf'),{AI_API_KEY:key},provider)).status,400);assert.equal((await quoteScan(request('image/jpeg','https://other.test'),{AI_API_KEY:key},provider)).status,403);assert.equal((await quoteScan(request(),{},provider)).status,503);assert.equal(calls,0);
});
test('incomplete OCR does not return a partial quote as a finished transcription',async()=>{
 const r=await quoteScan(request(),{AI_API_KEY:key},async()=>Response.json({choices:[{finish_reason:'length',message:{content:'half a quote'}}]}));assert.equal(r.status,502);assert.ok(!(await r.text()).includes('half a quote'));
});
