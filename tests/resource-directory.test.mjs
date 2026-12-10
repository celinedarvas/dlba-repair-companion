import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeResources} from '../lib/resource-directory.mjs';
import {initialResources} from '../lib/owner-resources.mjs';

test('directory merge preserves local resources and removes duplicate names',()=>{
 const remote={name:'Community workshop',category:'Training',description:'Workshop details',url:'https://example.org/'};
 const result=mergeResources(initialResources,{resources:[initialResources[0],remote]});
 assert.equal(result.length,initialResources.length+1);
 assert.deepEqual(result.at(-1),{...remote,category:'Training & career support'});
 assert.equal(mergeResources(initialResources,{resources:[]}).length,initialResources.length);
});
test('malformed directory data fails without changing the usable local list',()=>{
 const before=structuredClone(initialResources);
 for(const payload of [null,{}, {resources:null},{resources:[{}]},{resources:[{...initialResources[0],url:'javascript:alert(1)'}]}]) {
   assert.throws(()=>mergeResources(initialResources,payload),/Invalid resource/);
 }
 assert.deepEqual(initialResources,before);
});

test('financial partnerships stay separate from DIY and incoming categories normalize',()=>{
 const category=name=>initialResources.find(r=>r.name===name)?.category;
 assert.equal(category('Home Depot Rapid Pass'),'Financial help & discounts');
 assert.equal(category('DLBA Finish Line Grant'),'Financial help & discounts');
 assert.equal(category('Home Depot DIY guides and workshops'),'DIY guides & workshops');
 const incoming={name:'New discount',category:'Discounts',description:'A partnership discount',url:'https://example.org/discount'};
 assert.equal(mergeResources(initialResources,{resources:[incoming]}).at(-1).category,'Financial help & discounts');
});
