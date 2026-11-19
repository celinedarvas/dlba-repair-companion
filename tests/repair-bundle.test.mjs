import {test} from 'node:test';
import assert from 'node:assert/strict';
import {saveRepairBundle,loadRepairs,readRepairs} from '../public/legacy/repair-store.mjs';
const record={id:'11111111-1111-4111-8111-111111111111',name:'Outlet repair',trade:'Electrical',notes:'Broken outlet',message:'Please inspect it'};
const storage=new Map();globalThis.localStorage={getItem:key=>storage.get(key)||null};globalThis.window=new EventTarget();
test('failed photo upload never commits the repair metadata',async()=>{
 let committed=false;const previous=globalThis.fetch;globalThis.fetch=async()=>{committed=true;throw Error('must not run');};
 try{await assert.rejects(saveRepairBundle(record,async()=>{throw Error('Photo upload failed');}),/Photo upload failed/);assert.equal(committed,false);}finally{globalThis.fetch=previous;}
});
test('one save includes the repair name, notes, message and uploaded photo IDs',async()=>{
 const previous=globalThis.fetch;let uploaded=false;
 globalThis.fetch=async(url,options)=>{assert.equal(url,'/api/repair-records');assert.equal(uploaded,true);const body=JSON.parse(options.body);assert.equal(body.name,record.name);assert.equal(body.notes,record.notes);assert.equal(body.message,record.message);assert.deepEqual(body.photoIds,['photo-one','photo-two']);return Response.json({repair:{...body,storage:'account'}});};
 try{const saved=await saveRepairBundle(record,async id=>{assert.equal(id,record.id);uploaded=true;return ['photo-one','photo-two'];});assert.equal(saved.id,record.id);}finally{globalThis.fetch=previous;}
});
test('older browser records remain discoverable alongside account records',async()=>{
 storage.set('dlba-repairs-v1',JSON.stringify([{...record,id:'22222222-2222-4222-8222-222222222222',name:'Older browser note',versions:[]}]));
 const previous=globalThis.fetch;globalThis.fetch=async()=>Response.json({repairs:[{...record,versions:[],storage:'account'}]});
 try{await loadRepairs();const records=readRepairs();assert.equal(records.length,2);assert.equal(records.find(item=>item.name==='Older browser note').storage,'browser');assert.equal(records.find(item=>item.id===record.id).storage,'account');}finally{globalThis.fetch=previous;storage.clear();}
});
