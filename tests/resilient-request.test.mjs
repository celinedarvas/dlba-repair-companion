import test from 'node:test';
import assert from 'node:assert/strict';
import {requestJson,uniqueListings} from '../public/resilient-request.mjs';
test('a stalled network request times out and aborts without locking later retries',async()=>{
 let signal;
 await assert.rejects(requestJson('/slow',{timeoutMs:15,fetcher:(_url,options)=>{signal=options.signal;return new Promise(()=>{});}}),/too long/);
 assert.equal(signal.aborted,true);
 assert.deepEqual(await requestJson('/retry',{fetcher:async()=>({ok:true,json:async()=>({listings:[]})})}),{listings:[]});
});
test('HTTP errors, offline errors, and invalid JSON reject with recoverable errors',async()=>{
 await assert.rejects(requestJson('/limited',{fetcher:async()=>({ok:false,status:429})}),error=>error.status===429&&/Wait/.test(error.message));
 await assert.rejects(requestJson('/down',{fetcher:async()=>({ok:false,status:503})}),error=>error.status===503);
 await assert.rejects(requestJson('/offline',{fetcher:async()=>{throw Error('offline');}}),/offline/);
 await assert.rejects(requestJson('/bad-json',{fetcher:async()=>({ok:true,json:async()=>{throw Error('bad JSON');}})}),/couldn’t be read/);
});
test('one failed directory source does not prevent displaying the successful source',async()=>{
 const [listings,reviews]=await Promise.allSettled([
  requestJson('/contractors',{fetcher:async()=>({ok:true,json:async()=>({listings:[{id:'1',name:'Contractor',trades:['Plumbing']}]})})}),
  requestJson('/reviews',{timeoutMs:10,fetcher:async()=>new Promise(()=>{})})
 ]);
 assert.equal(listings.status,'fulfilled');assert.equal(reviews.status,'rejected');
 assert.equal(uniqueListings(listings.value.listings).length,1);
});
test('listing normalization handles malformed, duplicate, long, and multilingual data',()=>{
 const name='屋根の修理 🔧 العربية '+ 'Long contractor name '.repeat(10);
 const result=uniqueListings(null,[null,{}, {id:'1',name,trades:['General',null],coords:[NaN,-83]}, {id:'2',name:'Other',trades:[]}],[{id:'1',name,trades:['Plumbing'],coords:[42,-83]}]);
 assert.equal(result.length,2);assert.equal(result[0].name,name);assert.deepEqual(result[0].trades,['Plumbing']);assert.deepEqual(result[0].coords,[42,-83]);
 assert.equal(uniqueListings([{name:'Bad coordinates',trades:[],coords:[42]}])[0].coords,undefined);
});
