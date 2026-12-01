import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {demoQuoteText,demoQuoteReview,isDemoQuote} from '../public/legacy/demo-example.mjs';
import {buildQuoteReview} from '../public/legacy/quote-review-view.mjs';
import {readQuoteFile} from '../public/legacy/quote-file.mjs';

test('sample upload tolerates PDF whitespace but rejects a different amount or incomplete quote',()=>{
 assert.equal(isDemoQuote(demoQuoteText.replaceAll(' ','  ').replaceAll('\n','\n\n')),true);
 assert.equal(isDemoQuote(demoQuoteText.replace('Total: $225.00','Total: $900.00')),false);
 assert.equal(isDemoQuote(demoQuoteText.slice(0,180)),false);
});
test('the sample uses the real quote layout with benefits, concerns, overview and all follow-up questions',()=>{
 const {document}=parseHTML('<html><body></body></html>');globalThis.document=document;
 const result=buildQuoteReview(demoQuoteReview);document.body.append(result.content);
 const text=document.body.textContent;
 for(const required of ['Benefits','Concerns','Quote overview','Questions to ask before signing','$225','warranty','written approval'])assert.ok(text.includes(required),required);
 assert.equal(document.querySelectorAll('.quote-question-groups li').length,4);
 assert.equal(document.querySelectorAll('.quote-compact-card').length,1);
});
test('demo file reading rejects image scans before it can request AI processing',async()=>{
 await assert.rejects(readQuoteFile({name:'different-quote.jpg',size:25},{},()=>true,{allowScan:false}),/sample PDF/);
});
