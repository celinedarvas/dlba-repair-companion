import test from 'node:test';
import assert from 'node:assert/strict';
import {serveBuildAsset,preventStalePage} from '../lib/build-assets.mjs';
test('framework JS and CSS requests are served by the deployment asset binding',async()=>{
 for(const path of ['/chunks/page-123.js','/css/owner-123.css']){
  let received;
  const request=new Request('https://example.com/_next/static'+path);
  const response=await serveBuildAsset(request,{ASSETS:{fetch:async req=>{received=req;return new Response('asset content',{headers:{'Content-Type':path.endsWith('.js')?'application/javascript':'text/css'}});}}});
  assert.equal(received,request);assert.equal(response.status,200);assert.equal(await response.text(),'asset content');
 }
});
test('non-asset and write requests stay in the application router',async()=>{
 const env={ASSETS:{fetch:()=>{throw Error('must not fetch');}}};
 assert.equal(await serveBuildAsset(new Request('https://example.com/my-budget/'),env),null);
 assert.equal(await serveBuildAsset(new Request('https://example.com/_next/static/x.js',{method:'POST'}),env),null);
});
test('HTML and RSC responses cannot keep references to an old deployment in cache',()=>{
 for(const contentType of ['text/html; charset=utf-8','text/x-component']){
  const response=preventStalePage(new Response('page',{headers:{'Content-Type':contentType,'Cache-Control':'public, max-age=3600','Vary':'Cookie'}}));
  assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.equal(response.headers.get('Vary'),'Cookie');
 }
 const asset=new Response('script',{headers:{'Content-Type':'application/javascript','Cache-Control':'public, max-age=31536000, immutable'}});
 assert.equal(preventStalePage(asset),asset);
});
test('missing old chunks are not cached and HEAD requests reach asset storage',async()=>{
 const response=await serveBuildAsset(new Request('https://example.com/_next/static/old.js',{method:'HEAD'}),{ASSETS:{fetch:async req=>{assert.equal(req.method,'HEAD');return new Response(null,{status:404});}}});
 assert.equal(response.status,404);assert.equal(response.headers.get('Cache-Control'),'no-store');
});
