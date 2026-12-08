import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {storeQuoteTransfer,readQuoteTransfer,prepareQuoteTransfer,quoteTransferLifetime} from '../public/quote-transfer.mjs';
import {quoteBudgetActions,compactQuoteSave} from '../public/legacy/quote-result-actions.mjs';
import {applyQuotePrice} from '../public/quote-budget.mjs';
import {sampleHousePlan,budgetTotals} from '../lib/house-plan.mjs';
const scope='a'.repeat(64),other='b'.repeat(64),id='11111111-1111-4111-8111-111111111111';
const quote={title:'Kitchen plumbing',text:'Replace sink drain.\nProject total: $900'};
function memory(){const map=new Map();return {get length(){return map.size},key:i=>[...map.keys()][i],getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)}};
function dom(){const {document}=parseHTML('<html><body></body></html>');globalThis.document=document;return document;}
test('unsaved transfers keep quote text out of URLs and are scoped, temporary, and read-only',()=>{
 const storage=memory(),url=storeQuoteTransfer(quote,scope,storage,1000,id);
 assert.equal(new URL(url,'https://home.test').searchParams.get('quoteDraft'),id);assert.ok(!url.includes('900'));assert.ok(!url.includes('plumbing'));
 assert.deepEqual(readQuoteTransfer(id,scope,storage,1001),quote);assert.equal(readQuoteTransfer(id,other,storage,1001),null);assert.equal(readQuoteTransfer(id,'guest',storage,1001),null);assert.equal(readQuoteTransfer(id,scope,storage,1000+quoteTransferLifetime+1),null);
 assert.equal(readQuoteTransfer(id,scope,storage,999),null);assert.equal(readQuoteTransfer('../unsafe',scope,storage,1001),null);
});
test('guest and account transfers need no quote save and storage errors keep the user on the review',async()=>{
 for(const [status,data,currentScope]of [[401,{},'guest'],[200,{scope},scope]]){const storage=memory(),calls=[];const href=await prepareQuoteTransfer(quote,{storage,fetcher:async(url,options)=>{calls.push([url,options]);return new Response(JSON.stringify(data),{status})}});const token=new URL(href,'https://home.test').searchParams.get('quoteDraft');assert.deepEqual(readQuoteTransfer(token,currentScope,storage),quote);assert.equal(calls.length,1);assert.equal(calls[0][0],'/api/owner-plan');assert.equal(calls[0][1].method,undefined);}
 await assert.rejects(prepareQuoteTransfer(quote,{storage:memory(),fetcher:async()=>new Response('{}',{status:503})}),/Your quote is still here/);
 await assert.rejects(prepareQuoteTransfer(quote,{storage:{...memory(),setItem(){throw Error('Storage full')}},fetcher:async()=>new Response('{}',{status:401})}),/Storage full/);
});
test('an unsaved quote updates only a confirmed price and removes an obsolete saved-source link',()=>{
 const p=sampleHousePlan();p.rows[1].quoteRef={repairId:id,version:1};const previous=structuredClone(p.rows[1]);
 const rows=applyQuotePrice(p.rows,previous.id,900);assert.equal(rows[1].chosen,900);assert.equal(rows[1].source,'Contractor quote');assert.equal(rows[1].quoteRef,undefined);assert.equal(p.rows[1].chosen,null);assert.equal(rows.length,p.rows.length);
 assert.equal(budgetTotals(rows,p.buffer,p.available).remaining,budgetTotals(p.rows,p.buffer,p.available).remaining-1035);
 assert.deepEqual(rows.map(r=>r.id===previous.id?previous:r),p.rows);
});
test('budget action is immediately visible and navigates without a save operation',async()=>{
 const document=dom();let prepared=0,destination='';const view=quoteBudgetActions([{label:quote.title,text:quote.text}],{prepare:async q=>{prepared++;assert.equal(q.text,quote.text);return '/my-budget/?quoteDraft='+id+'#quote-price'},navigate:url=>destination=url});document.body.append(view.element);
 const button=view.element.querySelector('button');assert.equal(button.textContent,'Use this price in My Budget');assert.equal(view.element.querySelector('details'),null);assert.equal(prepared,0);await button.onclick();assert.equal(prepared,1);assert.ok(destination.startsWith('/my-budget/?quoteDraft='));
});
test('one-click quote saving asks only the question and then opens saved quotes',async()=>{
 const document=dom();let saves=0,opened=0;const panel=compactQuoteSave([{label:'Uploaded quote',text:quote.text}],{titles:['Kitchen drain'],save:async(text,title,repairId,name)=>{saves++;assert.equal(text,quote.text);assert.equal(title,'Kitchen drain');assert.equal(repairId,'');assert.equal(name,'Kitchen drain');return {id}},onOpenSaved:()=>opened++});document.body.append(panel);
 assert.equal(panel.querySelector('h3').textContent,'Want to save this quote?');assert.equal(panel.querySelectorAll('input,select,textarea').length,0);assert.equal(panel.querySelectorAll('button').length,1);assert.equal(saves,0);
 const button=panel.querySelector('button');await button.onclick();assert.equal(saves,1);assert.equal(panel.querySelector('h3').textContent,'Quote saved.');assert.equal(button.textContent,'Saved quotes');await button.onclick();assert.equal(opened,1);assert.equal(saves,1);
});
test('retrying a partly saved comparison does not save the first quote twice',async()=>{
 dom();let first=0,second=0;const panel=compactQuoteSave([{label:'One',text:'Quote one'},{label:'Two',text:'Quote two'}],{save:async(text,title,repairId)=>{if(text==='Quote one'){first++;return {id}}second++;assert.equal(repairId,id);if(second===1)throw Error('Try again');return {id}}});
 const button=panel.querySelector('button');await button.onclick();assert.equal(button.disabled,false);assert.equal(button.textContent,'Finish saving');await button.onclick();assert.equal(first,1);assert.equal(second,2);assert.equal(button.textContent,'Saved quotes');
});
