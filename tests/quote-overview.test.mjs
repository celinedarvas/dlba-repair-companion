import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {buildQuoteReview} from '../public/legacy/quote-review-view.mjs';
const fact=text=>({text,evidence:'Original quote wording.',missing:false});
function review(){return {
 summary:'FULL SUMMARY: supporting context stays available.',biggestDifference:'Alpha supplies the windows. With Beta, you buy them yourself.',canChooseYet:'Confirm the unpriced roofing before choosing.',
 quotes:[{quote:1,company:'Alpha Builders',project:'Window repair',title:'Alpha Builders · Window repair',source:'alpha.pdf',price:fact('Estimated total $12,000.'),takeaway:fact('Alpha supplies and installs windows.'),pros:[fact('Windows are included.'),fact('SECOND BENEFIT: labor warranty.')],cons:[fact('The materials allowance can change.'),fact('SECOND CONCERN: payment dates.')],fit:{when:'This may fit you better if you want the contractor to buy the windows.',why:'FULL REASON: it includes the windows and installation.'}},{quote:2,company:'Beta Renovation',project:'Window repair',title:'Beta Renovation · Window repair',source:'beta.pdf',price:fact('Hourly labor; no full total yet.'),takeaway:fact('Beta installs windows you buy.'),pros:[fact('You choose your own windows.')],cons:[fact('Roofing is not priced yet.')],fit:{when:'This may fit you better if you want to buy your own windows.',why:'You control the window order.'}}],
 beforeSigning:Array.from({length:5},(_,index)=>({quote:index%2+1,question:'QUESTION '+(index+1)+': please confirm this detail?',reason:'REASON '+(index+1)+': why this answer matters.'})),
 glossary:[{quote:1,term:'+/- 50%',text:'TERM EXPLANATION: the allowance can go up or down by half.',evidence:'Original allowance line.'}],
 comparison:[{topic:'Who buys the windows',whyItMatters:'This changes what you pay for yourself.',cells:[{quote:1,...fact('Alpha supplies them.'),question:''},{quote:2,...fact('You buy them.'),question:'Which windows should I buy?'}]}],
};}
function render(data=review()){
 const {document}=parseHTML('<html><body></body></html>');globalThis.document=document;
 const output=buildQuoteReview(data);const root=document.createElement('main');root.append(output.content);document.body.append(root);return {root,table:output.table,document};
}
function visibleText(node){
 if(node.nodeType===3)return node.textContent;
 if(node.nodeType!==1&&node.nodeType!==11)return '';
 if(node.hasAttribute?.('hidden'))return '';
 if(node.tagName==='DETAILS'&&!node.hasAttribute('open'))return visibleText([...node.children].find(child=>child.tagName==='SUMMARY'));
 return [...node.childNodes].map(visibleText).join(' ').replace(/\s+/g,' ').trim();
}
test('all overall conclusions share one home, while each contractor keeps all benefits and concerns together',()=>{
 const {root}=render(),summary=root.querySelector('.quote-consolidated-summary');
 for(const required of ['FULL SUMMARY','Confirm the unpriced roofing'])assert.ok(summary.textContent.includes(required),required);
 const first=root.querySelector('.quote-compact-card');
 for(const required of ['Windows are included.','SECOND BENEFIT','The materials allowance can change.','SECOND CONCERN','FULL REASON'])assert.ok(first.textContent.includes(required),required);
 assert.equal(root.querySelectorAll('.quote-compact-card details').length,0);
 for(const hidden of ['TERM EXPLANATION'])assert.ok(!visibleText(root).includes(hidden));
 assert.equal(root.querySelectorAll('.quote-compact-questions ol>li').length,6);
});
test('questions and reasons have one home, including older questions from the comparison table',()=>{
 const {root,table}=render(),questions=root.querySelector('.quote-signing-questions');
 assert.ok(visibleText(questions).includes('REASON 1'));
 assert.equal(root.textContent.split('QUESTION 1:').length-1,1);assert.equal(root.textContent.split('REASON 1:').length-1,1);
 assert.equal(questions.textContent.split('Which windows should I buy?').length-1,1);
 assert.ok(!table.textContent.includes('Which windows should I buy?'));
 const terms=root.querySelector('.quote-extra-details');assert.equal(terms.querySelector('summary').textContent,'Words and numbers explained');
 assert.ok(!terms.textContent.includes('FULL SUMMARY'));assert.ok(!terms.textContent.includes('QUESTION 1'));
});
test('all questions are visible in their contractor group',()=>{
 const {root}=render();
 const groups=root.querySelectorAll('.quote-question-groups section');
 assert.equal(groups.length,2);
 assert.ok(visibleText(groups[0]).includes('QUESTION 5'));
 assert.ok(visibleText(groups[1]).includes('QUESTION 4'));
 assert.ok(visibleText(groups[1]).includes('REASON 4'));
 assert.ok(!visibleText(groups[0]).includes('QUESTION 4'));
});
test('the single copy-all action includes the complete consolidated question list',async()=>{
 const {root}=render();let copied='';Object.defineProperty(globalThis,'navigator',{value:{clipboard:{async writeText(value){copied=value;}}},configurable:true});
 const button=root.querySelector('.quote-copy-all');assert.equal(button.textContent,'Copy all questions');await button.onclick();
 assert.ok(copied.includes('QUESTION 1'));assert.ok(copied.includes('QUESTION 5'));assert.ok(copied.includes('Which windows should I buy?'));assert.equal(copied.split('QUESTION 1:').length-1,1);
});
test('a canonical summary is not repeated when the legacy difference field contains the same text',()=>{
 const data=review();data.summary='A single complete comparison.';data.biggestDifference=data.summary;
 const {root}=render(data);assert.equal(root.textContent.split(data.summary).length-1,1);
});
test('a single-quote review does not invent a second contractor or three questions',()=>{
 const data=review();data.summary='The first quote includes the windows.';data.biggestDifference=data.summary;data.quotes=data.quotes.slice(0,1);data.beforeSigning=data.beforeSigning.filter(row=>row.quote===1).slice(0,2);data.comparison[0].cells=data.comparison[0].cells.slice(0,1);
 const {root}=render(data);assert.equal(root.querySelectorAll('.quote-compact-card').length,1);assert.equal(root.querySelectorAll('.quote-compact-questions ol>li').length,2);assert.ok(!visibleText(root).includes('Beta Renovation'));
});
