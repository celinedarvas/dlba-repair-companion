import test from 'node:test';
import assert from 'node:assert/strict';
import {contractorTabs,contractorStage} from '../public/contractor-navigation.mjs';
test('all five destinations have a distinct active tab',()=>{
 for(const [path,hash,search,expected] of [
 ['/contractor-hub/','','','home'],['/contractor-hub/','#prepare','','prepare'],
 ['/contractor-hub/','','?repair=123','prepare'],['/contractors/','','','directory'],
 ['/contractors/index.html','','','directory'],['/legacy/','','','quote'],
 ['/legacy/','#quote','','quote'],['/legacy/','#manual','','manual'],['/my-house/','','',null]
 ])assert.equal(contractorStage(path,hash,search),expected);
});
test('shared tabs link to the stage they activate',()=>{
 assert.equal(contractorTabs.length,5);
 assert.equal(new Set(contractorTabs.map(t=>t.key)).size,5);
 for(const item of contractorTabs){const url=new URL(item.href,'https://example.com');assert.equal(contractorStage(url.pathname,url.hash,url.search),item.key);}
});
