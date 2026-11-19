const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined&&text!==null)node.textContent=text;if(className)node.className=className;return node;};
function evidence(item){
 if(item.unverified)return el('p','Needs checking against the original quote.','quote-missing');
 if(!item.evidence)return el('p','Not stated in the text you shared.','quote-missing');
 const details=el('details',null,'quote-proof');details.append(el('summary','Wording in the quote'),el('blockquote',item.evidence));return details;
}
const key=value=>(value||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function unique(items,getText=item=>item.text){const seen=new Set();return items.filter(item=>{const value=key(getText(item));if(!value||seen.has(value))return false;seen.add(value);return true;});}
function bulletList(items){const list=el('ul');for(const item of unique(items))list.append(el('li',item.text));return list;}
export function allQuestions(review){
 const items=[...review.beforeSigning];
 for(const topic of review.comparison)for(const cell of topic.cells)if(cell.question&&!cell.unverified)items.push({quote:cell.quote,question:cell.question,reason:topic.whyItMatters});
 return unique(items,item=>item.quote+' '+item.question);
}
export function overviewQuestions(review){return allQuestions(review).slice(0,3);}
function disclosure(title){const details=el('details',null,'collapse collapse-arrow quote-more');details.append(el('summary',title,'collapse-title'));const body=el('div',null,'collapse-content');details.append(body);return {details,body};}
export function buildQuoteReview(review){
 const content=document.createDocumentFragment();
 if(review.notice){const notice=el('p',review.notice,'quote-review-notice');notice.setAttribute('role','status');content.append(notice);}
 const main=el('section',null,'quote-main-takeaway quote-compact-takeaway quote-consolidated-summary');
 main.append(el('h3','Quote overview'));
 if(review.summary)main.append(el('p',review.summary));
 const decision=review.canChooseYet;
 if(decision&&key(decision)!==key(review.summary)){
  const step=el('p',null,'quote-decision-step');
  step.append(el('strong','Before deciding: '),document.createTextNode(decision));
  main.append(step);
 }
 const cards=el('div',null,'quote-grid quote-fit-grid quote-compact-grid'+(review.quotes.length===1?' quote-grid-single':''));
 for(const quote of review.quotes){
  const card=el('article',null,'card card-border card-sm quote-fit-card quote-compact-card');const body=el('div',null,'card-body');
  body.append(el('h3',quote.company||quote.project||quote.title,'card-title'));
  if(quote.company)body.append(el('p',quote.project,'quote-project-label'));
  body.append(el('p',quote.price.text,'quote-price-line'));
  const facts=el('div',null,'quote-grouped-facts');
  for(const [label,items] of [['Benefits',quote.pros],['Concerns',quote.cons]]){if(!items.length)continue;const group=el('section');group.append(el('h4',label),bulletList(items));facts.append(group);}
  body.append(facts);
  const fit=el('div',null,'quote-compact-fit');fit.append(el('h4','When this could be a good fit'),el('p',quote.fit.when));
  if(quote.fit.why&&key(quote.fit.why)!==key(quote.fit.when)&&!quote.pros.some(item=>key(item.text)===key(quote.fit.why)))fit.append(el('p',quote.fit.why));
  body.append(fit);card.append(body);cards.append(card);
 }
 content.append(cards,main);
 const items=allQuestions(review);
 const questions=el('section',null,'quote-signing-questions quote-compact-questions');
 questions.append(el('h3','Questions to ask before signing'));
 const groups=el('div',null,'quote-grid quote-question-groups'+(review.quotes.length===1?' quote-grid-single':''));
 for(const [index,quote] of review.quotes.entries()){
  const group=el('section');
  group.append(el('h4',quote.company && review.quotes.filter(item=>item.company===quote.company).length===1 ? quote.company : quote.title));
  const list=el('ol');
  for(const row of items.filter(item=>item.quote===index+1)){
   const item=el('li');
   item.append(el('p',row.question,'question-text'));
   if(row.reason)item.append(el('p','Why ask: '+row.reason,'question-reason'));
   list.append(item);
  }
  group.append(list.children.length ? list : el('p','Check the original quote for details you want clarified.'));
  groups.append(group);
 }
 questions.append(groups);
 const copy=el('button','Copy all questions','btn btn-sm btn-ghost secondary quote-copy-all');copy.type='button';const status=el('span','','quote-copy-status');status.setAttribute('role','status');
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(items.map(row=>review.quotes[row.quote-1].title+'\n'+row.question).join('\n\n'));status.textContent='Copied. You can send these to the contractors.';}catch{status.textContent='Select the questions above to copy them.';}};
 if(items.length)questions.append(copy,status);else questions.append(el('p','Check the marked details with the contractors before making a choice.'));content.append(questions);
 if(review.glossary.length){const terms=disclosure('Words and numbers explained');terms.details.classList.add('quote-extra-details');for(const row of review.glossary){const item=el('div',null,'quote-term');item.append(el('strong',row.term),el('p',row.text));terms.body.append(item);}content.append(terms.details);}
 const table=el('table',null,'quote-table quote-meaning-table');const head=el('thead');const hr=el('tr');for(const title of ['What to compare',...review.quotes.map(quote=>quote.title)]){const th=el('th',title);th.scope='col';hr.append(th);}head.append(hr);table.append(head);
 const body=el('tbody');for(const topic of review.comparison){const row=el('tr');const th=el('th');th.scope='row';th.append(el('strong',topic.topic),el('p',topic.whyItMatters,'topic-reason'));row.append(th);for(const item of topic.cells){const cell=el('td');cell.append(el('p',item.text));cell.append(evidence(item));row.append(cell);}body.append(row);}table.append(body);
 const scroll=el('div',null,'quote-table-scroll');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',review.quotes.length===2?'Compare what each quote means':'Quote details');scroll.append(table);
 return {content,table:scroll};
}
export function sourceDetails(quotes){const details=el('details',null,'quote-originals');details.append(el('summary','Read the original quote text'));for(const quote of quotes){const section=el('section');section.append(el('h4',quote.label),el('pre',quote.text));details.append(section);}return details;}
