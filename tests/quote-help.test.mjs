import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quoteHelp,validateQuoteReview} from '../lib/quote-help.mjs';
const key='synthetic-quote-key';
const sources=[
 'ALPHA BUILDERS\nSunroom repair\nEstimated total $12,000. Windows supplied and installed. Deposit 20%. Paint color TBD. Materials allowance $2,000 +/- 50%. Warranty 1 year.',
 'BETA RENOVATION\nSunroom repair\nLabor $75/hour, estimated 94 hours. Owner supplies windows and door. Roofing TBD. No full total stated.',
];
const labels=['Alpha sunroom.pdf','Beta sunroom.pdf'];
const fact=(text,evidence,missing=false)=>({text,evidence,missing});
function modelResult(){return {
 summary:'Alpha includes the windows. With Beta, you still need to buy them, and the roofing price is missing. The two listed prices do not cover the same things.',
 biggestDifference:'Alpha supplies the windows. Beta leaves buying them to you and has not priced the roofing.',
 canChooseYet:'Ask Beta for the roofing price and Alpha for the highest expected materials cost before comparing the whole job.',
 quotes:[
  {quote:1,company:'ALPHA BUILDERS',project:fact('Sunroom repair','Sunroom repair'),price:fact('The listed estimate is $12,000.','Estimated total $12,000.'),takeaway:fact('The windows are supplied and installed.','Windows supplied and installed.'),pros:[fact('You do not have to buy the windows yourself.','Windows supplied and installed.')],cons:[fact('The materials budget can change.','Materials allowance $2,000 +/- 50%.')],fit:{when:'This may fit you better if you want the contractor to supply the windows.',why:'Buying and installing the windows are included.',evidence:'Windows supplied and installed.',missing:false}},
  {quote:2,company:'BETA RENOVATION',project:fact('Sunroom repair','Sunroom repair'),price:fact('There is no full project price yet.','No full total stated.'),takeaway:fact('You buy the windows and door yourself.','Owner supplies windows and door.'),pros:[fact('You can choose and buy the windows yourself.','Owner supplies windows and door.')],cons:[fact('The roofing still needs a price.','Roofing TBD.')],fit:{when:'This may fit you better if you want to buy your own windows.',why:'The quote says the owner supplies them.',evidence:'Owner supplies windows and door.',missing:false}},
 ],
 comparison:[{topic:'Who buys the windows',whyItMatters:'Buying windows yourself adds work and cost outside the contractor’s labor.',cells:[{quote:1,...fact('Alpha supplies and installs them.','Windows supplied and installed.'),question:''},{quote:2,...fact('You supply them.','Owner supplies windows and door.'),question:'Which windows should I buy, and what will they cost?'}]},{topic:'What is still undecided',whyItMatters:'An undecided color is different from roofing that has no price.',cells:[{quote:1,...fact('The paint color is not chosen yet.','Paint color TBD.'),question:'Will my paint choice change the price?'},{quote:2,...fact('The roofing price is not set.','Roofing TBD.'),question:'What will the roofing work cost?'}]}],
 beforeSigning:[{quote:1,question:'What is the highest expected materials cost?',reason:'The allowance may change.',evidence:'Materials allowance $2,000 +/- 50%.',missing:false},{quote:2,question:'What is the price for roofing?',reason:'You need that price to compare the whole job.',evidence:'Roofing TBD.',missing:false}],
 glossary:[{quote:1,term:'+/- 50%',...fact('The materials estimate can go up or down by half. The quote does not say this applies to the whole job.','Materials allowance $2,000 +/- 50%.')}],
};}
const request=(body={quotes:sources.map((text,index)=>({text,label:labels[index]}))},origin='https://home.test')=>new Request('https://home.test/api/quote-help',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
const response=result=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]});

test('review uses the server key, names contractors and returns supported tradeoffs and specific questions',async()=>{
 let payload;const r=await quoteHelp(request(),{AI_API_KEY:key},async(url,opts)=>{assert.equal(url,'https://api.toolkit.umgpt.umich.edu/v1/chat/completions');assert.equal(opts.headers.Authorization,'Bearer '+key);payload=JSON.parse(opts.body);assert.equal(payload.response_format.type,'json_object');assert.ok(!opts.body.includes(key));return response(modelResult());});
 assert.equal(r.status,200);const result=await r.json();assert.equal(result.quotes[0].title,'ALPHA BUILDERS · Sunroom repair');assert.equal(result.quotes[1].title,'BETA RENOVATION · Sunroom repair');assert.ok(result.quotes.every(quote=>quote.fit.when.startsWith('This may fit you better if')));assert.equal(result.glossary[0].term,'+/- 50%');assert.ok(result.comparison[1].cells[0].question.includes('paint'));assert.ok(result.comparison[1].cells[1].question.includes('roofing'));assert.ok(!JSON.stringify(result).includes(key));assert.ok(payload.messages[0].content.includes('an undecided paint color is different'));
});
test('evidence from another contractor cannot support a finding',()=>{
 const result=modelResult();result.quotes[0].pros[0].evidence='Owner supplies windows and door.';const review=validateQuoteReview(result,sources,labels);assert.equal(review.quotes[0].pros[0].unverified,true);assert.ok(!review.quotes[0].pros[0].text.includes('buy the windows yourself'));
});
test('missing details must be identified as missing, not passed off as stated facts',()=>{
 const result=modelResult();result.quotes[0].cons=[fact('The remaining payment dates are not stated.','',true)];assert.equal(validateQuoteReview(result,sources,labels).quotes[0].cons[0].missing,true);
 result.quotes[0].cons[0].missing=false;assert.equal(validateQuoteReview(result,sources,labels).quotes[0].cons[0].unverified,true);
});
test('unsupported contractor names are replaced with a clear unknown label',()=>{
 const result=modelResult();result.quotes[0].company='INVENTED COMPANY';assert.ok(validateQuoteReview(result,sources,labels).quotes[0].title.startsWith('Contractor not named'));
});
test('confusing symbols must actually occur in the cited quote',()=>{
 const result=modelResult();result.glossary[0].term='plus 90%';assert.deepEqual(validateQuoteReview(result,sources,labels).glossary,[]);
});
test('duplicate, empty, oversized and cross-origin input never calls the provider',async()=>{
 let calls=0;const provider=async()=>{calls++;return response(modelResult());};
 for(const input of [{quotes:[sources[0],sources[0]]},{quotes:['']},{quotes:['x'.repeat(40001)]},{quotes:[]}])assert.equal((await quoteHelp(request(input),{AI_API_KEY:key},provider)).status,400);
 assert.equal((await quoteHelp(request(undefined,'https://other.test'),{AI_API_KEY:key},provider)).status,403);assert.equal(calls,0);
});
test('visitor keys cannot replace the saved backend connection',async()=>{
 let calls=0;const r=await quoteHelp(request({quotes:sources,geminiApiKey:key}),{},async()=>{calls++;return response(modelResult());});assert.equal(r.status,503);assert.equal(calls,0);
});
test('quota errors and incomplete model output never pretend the comparison finished or reveal secrets',async()=>{
 let calls=0;const quota=await quoteHelp(request(),{AI_API_KEY:key},async()=>{calls++;return new Response(key,{status:429});});assert.equal(quota.status,429);assert.equal(calls,1);assert.ok(!(await quota.text()).includes(key));
 const cut=await quoteHelp(request(),{AI_API_KEY:key},async()=>Response.json({choices:[{finish_reason:'length',message:{content:'incomplete'}}]}));assert.equal(cut.status,502);
 const failed=await quoteHelp(request(),{AI_API_KEY:key},async()=>{throw Error(key)});assert.equal(failed.status,502);assert.ok(!(await failed.text()).includes(key));
});

test('numbered passages retrieve the original wording instead of trusting a rewritten excerpt',()=>{
 const result=modelResult();
 result.quotes[0].price={text:'The listed estimate is $12,000.',citations:[3],missing:false};
 const review=validateQuoteReview(result,sources,labels);
 assert.equal(review.quotes[0].price.evidence,'Estimated total $12,000.');
 result.quotes[0].price.citations=[999];
 const partial=validateQuoteReview(result,sources,labels);assert.equal(partial.quotes[0].price.unverified,true);assert.ok(partial.notice);assert.equal(partial.quotes[1].title,'BETA RENOVATION · Sunroom repair');
});
test('separate supported passages can back one explanation without inventing a combined quotation',()=>{
 const result=modelResult();
 result.quotes[0].takeaway={text:'Alpha supplies the windows, but the materials allowance can change.',citations:[4,7],missing:false};
 const review=validateQuoteReview(result,sources,labels);
 assert.equal(review.quotes[0].takeaway.evidence,'Windows supplied and installed.\n\nMaterials allowance $2,000 +/- 50%.');
});
test('an estimate cannot be presented as a mostly fixed price in the fit suggestion',()=>{
 const result=modelResult();result.quotes[0].fit.when='This may fit you better if you want a mostly fixed price including windows.';
 assert.equal(validateQuoteReview(result,sources,labels).quotes[0].fit.when,'This may fit you better if you want a written estimate including windows.');
});
test('valid references can repeat, use numeric strings, or include more than four passages',()=>{
 const result=modelResult();result.quotes[0].takeaway={text:'A summary supported by several parts of the quote.',citations:[1,'2',3,4,5,1,'3'],missing:false};
 const review=validateQuoteReview(result,sources,labels);assert.equal(review.notice,undefined);assert.ok(review.quotes[0].takeaway.evidence.includes('Deposit 20%.'));assert.equal(review.quotes[0].takeaway.evidence.split('ALPHA BUILDERS').length,2);
});
test('a bad reference hides that claim and question without discarding the other contractor’s review',()=>{
 const result=modelResult();result.comparison[0].cells[0]={quote:1,text:'A claim that must not be shown.',citations:[999],missing:false,question:'A question based on that unsupported claim?'};
 const review=validateQuoteReview(result,sources,labels);assert.equal(review.comparison[0].cells[0].unverified,true);assert.equal(review.comparison[0].cells[0].question,'');assert.ok(!JSON.stringify(review).includes('A claim that must not be shown'));assert.ok(review.comparison[0].cells[1].text.includes('supply'));assert.ok(review.beforeSigning.length>=2);assert.ok(!review.beforeSigning.some(row=>row.question.includes('unsupported claim')));
});
test('extra follow-up questions are capped without dropping either contractor or the review',()=>{
 const result=modelResult();const alpha=result.beforeSigning[0],beta=result.beforeSigning[1];
 result.beforeSigning=[...Array.from({length:12},(_,index)=>({...alpha,question:'Supported question '+index+'?'})),beta];
 const review=validateQuoteReview(result,sources,labels);assert.equal(review.beforeSigning.length,10);assert.ok(review.beforeSigning.some(row=>row.quote===2));assert.equal(review.quotes.length,2);
});
test('missing optional question and glossary lists do not stop a supported comparison',()=>{
 const result=modelResult();delete result.beforeSigning;delete result.glossary;
 const review=validateQuoteReview(result,sources,labels);assert.ok(review.beforeSigning.length>0);assert.deepEqual(review.glossary,[]);assert.equal(review.quotes.length,2);
});
test('comparison summary does not present a listed estimate as a mostly fixed price',()=>{
 const result=modelResult();result.summary='Alpha offers a mostly fixed price.';result.biggestDifference='Beta has unpriced tasks, unlike Alpha’s mostly set total.';
 const review=validateQuoteReview(result,sources,labels);assert.equal(review.summary,'Alpha offers a listed estimate.');assert.equal(review.biggestDifference,'Beta has unpriced tasks, unlike Alpha’s estimated total.');
});

test('one canonical summary is enough; duplicate overall and contractor takeaways are not required',()=>{
 const result=modelResult();delete result.biggestDifference;for(const quote of result.quotes)delete quote.takeaway;for(const topic of result.comparison)for(const cell of topic.cells)delete cell.question;
 const review=validateQuoteReview(result,sources,labels);assert.equal(review.summary,result.summary);assert.equal(review.biggestDifference,result.summary);assert.equal(review.notice,undefined);assert.equal(review.beforeSigning.length,2);
});
test('the consolidated summary does not turn a variable materials allowance into fixed materials',()=>{
 const result=modelResult();result.summary="The difference is Alpha's fixed materials and included windows versus Beta's owner-supplied windows.";
 assert.equal(validateQuoteReview(result,sources,labels).summary,"The difference is Alpha's materials allowance and included windows versus Beta's owner-supplied windows.");
});

test('finished reviews persist across requests, stay private, and reopening uses no AI',async()=>{
 const {DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(':memory:');
 const DB={prepare(sql){return {async run(){return db.prepare(sql).run();},bind(...args){return {async first(){return db.prepare(sql).get(...args)||null;},async run(){return db.prepare(sql).run(...args);}};}};}};
 const make=(quotes,lookupOnly=false,owner='one')=>{const r=request({quotes,lookupOnly});r.headers.set('oai-authenticated-user-id',owner);r.headers.set('oai-authenticated-user-email',owner+'@example.test');return r;};
 let calls=0;const provider=async()=>{calls++;return response(modelResult());};
 const env={DB,AI_API_KEY:key};
 const initial=await (await quoteHelp(make(sources),env,provider)).json();assert.equal(initial.reviewSaved,true);assert.equal(calls,1);
 const reopened=await (await quoteHelp(make(sources,true),env,provider)).json();assert.equal(reopened.savedReview,true);assert.equal(reopened.summary,initial.summary);assert.equal(calls,1);
 const reverse=await (await quoteHelp(make([...sources].reverse(),true),env,provider)).json();assert.equal(reverse.quotes[0].company,'BETA RENOVATION');assert.equal(reverse.quotes[0].quote,1);assert.equal(calls,1);
 const other=await (await quoteHelp(make(sources,true,'two'),env,provider)).json();assert.equal(other.needsReview,true);assert.equal(calls,1);
 const oldSingle=await (await quoteHelp(make([sources[0]],true),env,provider)).json();assert.equal(oldSingle.needsReview,true);assert.equal(calls,1);
 const changed=await (await quoteHelp(make([sources[0]+' Updated price',sources[1]],true),env,provider)).json();assert.equal(changed.needsReview,true);assert.equal(calls,1);
 const single=modelResult();single.quotes=single.quotes.slice(0,1);single.comparison=single.comparison.map(row=>({...row,cells:row.cells.slice(0,1)}));single.beforeSigning=single.beforeSigning.filter(row=>row.quote===1);
 const singleProvider=async()=>{calls++;return response(single);};
 assert.equal((await (await quoteHelp(make([sources[0]]),env,singleProvider)).json()).reviewSaved,true);
 assert.equal((await (await quoteHelp(make([sources[0]],true),env,singleProvider)).json()).savedReview,true);assert.equal(calls,2);

});
