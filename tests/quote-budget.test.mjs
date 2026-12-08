import test from 'node:test';
import assert from 'node:assert/strict';
import {applyQuotePrice,priceImpact,quoteBudgetUrl,quoteRecordUrl,validQuoteRef} from '../public/quote-budget.mjs';
import {quoteTotal} from '../public/legacy/repair-store.mjs';
import {sampleHousePlan,budgetTotals} from '../lib/house-plan.mjs';
import {validPlan,ownerPlan} from '../lib/owner-plan.mjs';
const ref={repairId:'11111111-1111-4111-8111-111111111111',version:2};
test('a quote replaces only the selected repair, retains its source, and includes buffer in the impact',()=>{
 const p=sampleHousePlan(),before=structuredClone(p),row=p.rows[1];
 const rows=applyQuotePrice(p.rows,row.id,2000,ref);
 assert.deepEqual(p,before);assert.equal(rows[1].chosen,2000);assert.deepEqual(rows[1].quoteRef,ref);assert.equal(rows[1].source,'Contractor quote');
 assert.deepEqual(rows[0],p.rows[0]);assert.equal(priceImpact(row.chosen,2000,p.buffer),2300);
 assert.equal(budgetTotals(rows,p.buffer,p.available).remaining,budgetTotals(p.rows,p.buffer,p.available).remaining-2300);
 const undone=rows.map(r=>r.id===row.id?row:r);assert.deepEqual(undone,p.rows);
 assert.ok(validPlan({...p,rows}));
});
test('invalid amounts, missing repairs, and unsafe references cannot update a budget',()=>{
 const p=sampleHousePlan();for(const amount of [-1,NaN,Infinity,100000001,'2000'])assert.throws(()=>applyQuotePrice(p.rows,p.rows[0].id,amount,ref));
 assert.throws(()=>applyQuotePrice(p.rows,'missing',2000,ref));
 for(const bad of [{...ref,version:0},{...ref,version:51},{...ref,repairId:'javascript:alert(1)'},null]){assert.equal(validQuoteRef(bad),false);assert.equal(quoteRecordUrl(bad),null);assert.throws(()=>applyQuotePrice(p.rows,p.rows[0].id,2000,bad));}
 assert.equal(validPlan({...p,rows:[{...p.rows[0],quoteRef:{...ref,version:99}}]}),false);
});
test('quote links carry only a record reference and do not guess a price from deposits or ambiguous totals',()=>{
 const url=new URL(quoteBudgetUrl(ref.repairId,ref.version),'https://home.test');assert.equal(url.searchParams.get('quoteRepair'),ref.repairId);assert.equal(url.searchParams.get('quoteVersion'),'2');assert.equal([...url.searchParams].length,2);
 assert.equal(quoteTotal('Deposit: $500\nSubtotal: $1,200'),null);assert.equal(quoteTotal('Total: $1,000\nTotal: $2,000'),null);assert.equal(quoteTotal('Deposit: $500\nProject total: $2,000'),2000);
 assert.ok(quoteRecordUrl(ref).endsWith('version=2#quote'));
});
test('linked quote metadata round-trips in an owner-scoped plan and unauthenticated saves fail',async()=>{
 const records=new Map(),env={DB:{prepare(){return {bind(...args){return {async first(){return records.has(args[0])?{plan:records.get(args[0])}:null},async run(){records.set(args[0],args[1]);return {success:true}}}}}}}};
 const p=sampleHousePlan();p.rows=applyQuotePrice(p.rows,p.rows[1].id,1200,ref);
 const req=(method,owner,body)=>new Request('https://home.test/api/owner-plan',{method,headers:{origin:'https://home.test','content-type':'application/json',...(owner?{'oai-authenticated-user-id':owner,'oai-authenticated-user-email':'a@example.test'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 assert.equal((await ownerPlan(req('POST','one',p),env)).status,200);
 const loaded=await (await ownerPlan(req('GET','one'),env)).json();assert.deepEqual(loaded.plan.rows[1].quoteRef,ref);
 assert.equal((await (await ownerPlan(req('GET','two'),env)).json()).plan,null);
 assert.equal((await ownerPlan(req('POST','',p),env)).status,401);
});
