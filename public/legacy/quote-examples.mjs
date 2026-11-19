import {readRepairs} from "./repair-store.mjs";
import {setupRepairHistory} from "./repair-history.mjs";
import {buildQuoteReview,sourceDetails} from "./quote-review-view.mjs";
const missing = "The quote doesn’t say.";
const dagTerms = "The quote mentions a separate contract. Ask to see it and check if there’s a warranty.";
const dagCleanup = "They’ll clean up each day and take away the construction waste.";
const dagExtras = "If they need to rebuild the frame of the west wall or find damage after work starts, that could cost more.";

export const quoteExamples = {
  northeast: {
    name: "DAG · Northeast corner room",
    bestFor: "This one makes sense if you just need to replace one window and two doors.",
    clarify: "Ask if you’ll need to pay for a permit and when the rest of the money is due.",
    questions: {windows: "Can you confirm the total covers both buying and installing the window and both doors?", payment: "After the $5,740 deposit, what are the amounts and due dates for the rest?"},
    fields: {
      price: "$11,482.34 project estimate for one window, an entry door, and a storm door.",
      windows: "DAG supplies and installs the specified window and doors. Door installation charges are listed separately in the estimate.",
      finishes: "Interior and exterior trim work and related paint or stain are included.",
      permits: "The permit line says “None Specified” and lists $0.",
      payment: "$5,740 due at signing. The quote doesn’t say how much you’ll pay after that or when.",
      extra: "The estimate leaves out problems the contractor discovers after work starts, such as hidden damage.",
      cleanup: dagCleanup,
      terms: dagTerms,
    },
  },
  three: {
    name: "DAG · Three-season room",
    bestFor: "This one covers three insulated windows, floor tile, and painting. It’s for a three-season room.",
    clarify: "The quote gives the deposit, but the rest of the payment schedule is unclear. Rebuilding the west wall frame could cost extra.",
    fields: {
      price: "$25,820.05 estimated total with three insulated windows. In the quote, “Option A” is the name for those windows.",
      finishes: "Painting and floor tile are included.",
      drainage: "Footing and drainage work are not listed.",
      windows: "DAG buys and installs three insulated windows and a storm door. The estimate includes the windows.",
      permits: "The permit line says “None Specified” and lists $0.",
      payment: "$12,910 due at signing. The quote doesn’t say how much you’ll pay after that or when.",
      extra: dagExtras,
      cleanup: dagCleanup,
      terms: dagTerms,
    },
    questions: {
      windows: "Can you confirm the three insulated windows are the package included in my total?",
      payment: "After the $12,910 deposit, what are the amounts and due dates for the rest?",
      extra: "If the west wall needs new framing or you find hidden damage, can you send the added price and wait for my written approval?",
    },
  },
  four: {
    name: "DAG · Four-season room proposal",
    bestFor: "This one includes more insulation and electrical work.",
    clarify: "The file says four-season, but the work description says three-season. Check if the room will have heating and cooling.",
    fields: {
      price: "$46,291.93 project estimate. Includes insulation, electrical work, a raised concrete floor, and detectors. Ask which type of room this price is for.",
      windows: "DAG lists three windows, one entry door, and one storm door, with separate prices for the product packages.",
      finishes: "Floor tile and wall painting are included.",
      permits: "Required permitting is listed at $1,550 and is included in the estimate.",
      payment: "$23,145 due at signing. The quote doesn’t say how much you’ll pay after that or when.",
      extra: dagExtras,
      cleanup: dagCleanup,
      terms: dagTerms,
    },
    questions: {
      price: "Is this a three-season room or a four-season room I can heat and cool? Is the equipment included?",
      permits: "Does the $1,550 cover all required permits, and will you handle them?",
      payment: "After the $23,145 deposit, what are the amounts and due dates for the rest?",
      extra: "If the west wall needs new framing or you find hidden damage, can you send the added price and wait for my written approval?",
    },
  },
  hadley: {
    name: "Hadley · Three-season room",
    bestFor: "This one lists work under the room to support it and help water drain away. You’ll need to buy the windows and door yourself.",
    clarify: "Some work still needs a price, and you’ll need to buy the windows and door. Ask what the whole job will cost.",
    fields: {
      price: "$75/hour × 94 estimated hours = $7,050 for listed labor. $2,850 materials allowance. Several tasks still need a price.",
      finishes: "Painting and interior finish work still need a price.",
      drainage: "Footing and channel drain work are listed with estimated hours.",
      windows: "The homeowner supplies the windows and door. Hadley lists installation in the labor estimate.",
      extra: "Roofing, insulation, interior finishes, painting, and finish electrical still need prices. The contractor adds 15% to the cost of materials they bring.",
      cleanup: "The quote lists a $100 waste disposal allowance.",
    },
    questions: {
      price: "Can you price the unfinished items and tell me if the $2,850 materials budget already includes the extra 15%?",
      windows: "Which windows and door do I need to buy, and does your estimate cover installing all of them?",
      extra: "Can you estimate the five unpriced tasks in writing and get my approval before doing extra work?",
    },
  },
};


function exampleQuoteText(example) {
 return 'Contractor and project: '+example.name+'\n'+Object.entries(example.fields).map(([field,value])=>field+': '+value).join('\n');
}

function clarifyHadleySample(review, inputs) {
 const index = inputs.findIndex(input => input.text.trim() === exampleQuoteText(quoteExamples.hadley));
 if(index < 0) return review;
 const quoteNumber = index + 1;
 const followUps = [
  {question:'Which windows and door do I need to buy, and is installing them included in your labor estimate?',reason:'You supply the windows and door, so their purchase price is outside the labor and materials subtotal.'},
  {question:'Can you give me a written estimate for roofing, insulation, finishes, painting, and electrical work, and show whether disposal costs extra?',reason:'Those tasks don’t have prices yet. The quote also lists a $100 disposal allowance.'},
  {question:'Does the $2,850 materials allowance include your 15% markup, and what happens if materials cost more?',reason:'The markup and any amount above the allowance could increase what you pay.'},
 ];
 return {
  ...review,
  quotes:review.quotes.map((quote,i)=>i===index ? {...quote,price:{...quote.price,text:'$9,900 labor and materials subtotal. $7,050 is estimated labor and $2,850 is the budget set aside for materials. Actual material costs can differ. The full project total is unknown.'},pros:quote.pros.filter(item=>!(/labor/i.test(item.text)&&/DAG/i.test(item.text)))} : quote),
  glossary:review.glossary.filter(row=>!(/materials? allowance/i.test(row.term) && (row.quote==null || row.quote===quoteNumber))),
  beforeSigning:[...review.beforeSigning.filter(row=>row.quote!==quoteNumber),...followUps.map(row=>({...row,quote:quoteNumber}))],
  comparison:review.comparison.map(topic=>({...topic,cells:topic.cells.map(cell=>cell.quote===quoteNumber?{...cell,question:''}:cell)})),
 };
}

function element(tag,value,className){const item=document.createElement(tag);if(value!==undefined&&value!==null)item.textContent=value;if(className)item.className=className;return item;}
export function setupQuoteExamples(){
 const byId=id=>document.getElementById(id),result=byId('results');
 const picks=[byId('quoteExample1'),byId('quoteExample2')],texts=[byId('quoteText'),byId('secondQuoteText')];
 let comparing=false,savedReview=null,secondImport=0,reviewController=null,revision=0;
 const cache=new Map();
 window.addEventListener('choose-saved-quotes',()=>show('savedQuotesView'));
 byId('savedQuotesBack').onclick=()=>show(savedReview?'results':'quoteStart');
 const history=setupRepairHistory((versions,numbers,name)=>{savedReview={name,quotes:versions.map((version,index)=>({label:version.title||name+' · saved '+new Date(version.added).toLocaleDateString(),text:version.text}))};comparing=versions.length===2;void review();});
 function show(id){if(id!=='results'){reviewController?.abort();revision++;}for(const view of ['quoteStart','quoteForm','results','savedQuotesView'])byId(view).hidden=view!==id;const heading=byId(id).querySelector('h2,h3');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
 function update(){
  byId('secondQuote').hidden=!comparing;byId('quoteFiles').classList.toggle('quote-grid-single',!comparing);
  byId('uploadTitle').textContent=comparing?'Add the two quotes you want to compare':'Add your quote';
  byId('uploadIntro').textContent=comparing?'We’ll explain the main differences, what could cost extra, and when each one may fit you better.':'We’ll explain what you’re paying for and what to ask before you sign.';
  byId('firstQuoteLabel').textContent=comparing?'First document':'Your document';byId('review').textContent=comparing?'Compare my quotes':'Help me understand this quote';
  byId('changeOrderPanel').hidden=true;byId('quoteInputError').hidden=true;
  for(let i=0;i<2;i++){const example=quoteExamples[picks[i].value];byId('ownQuote'+(i+1)).hidden=Boolean(example);const name=byId('quoteName'+(i+1));name.textContent=example?.name||'';name.hidden=!example;}
 }
 function chooseMode(compare){savedReview=null;comparing=compare;for(let i=0;i<2;i++){picks[i].value='';texts[i].value='';texts[i].dataset.fileName='';byId(i===0?'fileStatus':'secondFileStatus').textContent='';byId('quoteSource'+(i+1)).open=false;}update();show('quoteForm');}
 byId('oneQuoteMode').onclick=()=>chooseMode(false);byId('twoQuoteMode').onclick=()=>chooseMode(true);byId('quoteBack').onclick=()=>show('quoteStart');
 document.querySelectorAll('[data-tab="quote"]').forEach(link=>link.addEventListener('click',()=>show('quoteStart')));document.addEventListener('quote-trade-change',()=>show('quoteStart'));
 for(const pick of picks){for(const [id,example]of Object.entries(quoteExamples)){const option=element('option',example.name);option.value=id;pick.append(option);}pick.onchange=update;}
 texts[1].addEventListener('input',()=>{secondImport++;texts[1].dataset.fileName='';byId('secondFileStatus').textContent='';});
 byId('secondQuoteFile').onchange=async event=>{const file=event.target.files[0];event.target.value='';if(!file)return;const current=++secondImport,status=byId('secondFileStatus');status.textContent='Reading '+file.name+'…';try{const {readQuoteFile}=await import('./quote-file.mjs');const text=await readQuoteFile(file,status,()=>current===secondImport);if(current!==secondImport)return;texts[1].value=text;texts[1].dataset.fileName=file.name;status.textContent='Added '+file.name+'. Check the text before comparing.';}catch(error){if(current===secondImport)status.textContent=error.message||'Could not read this file. You can paste the text instead.';}};
 function selected(index){const example=quoteExamples[picks[index].value];return example?{label:'Sample: '+example.name,text:exampleQuoteText(example)}:{label:texts[index].dataset.fileName||'Pasted document '+(index+1),text:texts[index].value.trim()};}
 function button(label,callback,secondary=true){const node=element('button',label,secondary?'secondary':'');node.type='button';node.onclick=callback;return node;}
 function savePanel(quotes,titles){
  if(savedReview)return element('p',quotes.length===1?'This quote is saved in your account.':'These quotes are saved in your account.','quote-already-saved');
  const panel=byId('saveVersionTemplate').content.firstElementChild.cloneNode(true),find=id=>panel.querySelector('#'+id);
  find('quoteSaveHeading').textContent=quotes.length===2?'Save these quotes':'Save this quote';
  const picker=find('quoteRepair'),name=find('newQuoteRepair'),save=find('saveQuotes'),status=find('quoteSaveStatus');
  name.value=quotes.length===2?'Quote comparison':'Contractor quote';
  name.defaultValue=name.value;
  name.addEventListener('input',()=>{name.dataset.edited='true';});
  const existingRepairs=element('optgroup');
  existingRepairs.label='Existing repairs';
  for(const repair of readRepairs())existingRepairs.append(new Option(repair.name,repair.id));
  if(existingRepairs.children.length)picker.append(existingRepairs);
  if([...picker.options].some(option=>option.value===history.linkedRepair))picker.value=history.linkedRepair;
  const names=()=>{find('newQuoteRepairField').hidden=Boolean(picker.value);};names();picker.onchange=()=>{names();status.textContent='';save.disabled=false;save.textContent=quotes.length===2?'Save both quotes':'Save quote';};
  save.textContent=quotes.length===2?'Save both quotes':'Save quote';
  const done=new Map();
  save.onclick=async()=>{
   if(!picker.value&&!name.value.trim()){status.textContent='Give this repair a name so you can find the quotes later.';name.focus();return;}
   save.disabled=true;save.textContent='Saving…';picker.disabled=name.disabled=true;
   let repairId=picker.value;
   try{
    for(const [index,quote]of quotes.entries()){
     const existing=readRepairs().find(item=>item.id===repairId);
     if(done.get(index)===repairId||existing?.versions?.some(version=>version.text===quote.text.trim()))continue;
     const saved=await history.save(quote.text,(titles?.[index]||quote.label).slice(0,100),repairId,name.value);
     repairId=saved.id;done.set(index,repairId);
     if(![...picker.options].some(option=>option.value===repairId)){
      existingRepairs.append(new Option(saved.name,repairId));
      if(!existingRepairs.parentNode)picker.append(existingRepairs);
     }
     picker.value=repairId;names();
    }
    status.textContent='Saved to your account. Open Saved quotes above to find '+(quotes.length===2?'them':'it')+' later.';save.textContent=quotes.length===2?'✓ Both quotes saved':'✓ Quote saved';
   }catch(error){status.textContent=(done.size?'Some quotes were saved. ':'')+(error.message||'Couldn’t save. Try again.');save.textContent='Try saving again';save.disabled=false;}
   finally{picker.disabled=name.disabled=false;}
  };
  return panel;
 }
 async function review(generate=false){
  const quotes=savedReview?.quotes||(comparing?[selected(0),selected(1)]:[selected(0)]);
  if(quotes.some(quote=>!quote.text)){const error=byId('quoteInputError');error.textContent='Upload a document or paste text for each quote first.';error.hidden=false;return;}
  if(quotes.length===2&&quotes[0].text.replace(/\s+/g,' ').trim()===quotes[1].text.replace(/\s+/g,' ').trim()){const error=byId('quoteInputError');error.textContent='These have the same text. Add a different quote to compare.';error.hidden=false;return;}
  reviewController?.abort();const controller=new AbortController();reviewController=controller;const current=++revision;
  result.replaceChildren(element('h2',quotes.length===2?'Compare your quotes':'Understand your quote'));
  const caption=element('p','AI-assisted review of the wording you shared. Check the original quotes and get changes in writing.','quote-review-caption');result.append(caption);
  const content=element('div',null,'quote-analysis-content');const loading=element('div',null,'quote-review-loading');loading.setAttribute('role','status');loading.append(element('h3',quotes.length===2?'Looking at the differences…':'Reading your quote…'),element('p','Checking the work, prices, payment terms, and what still needs an answer.'));content.append(loading);result.append(content);
  const titles=[];const tools=element('section',null,'quote-decision-tools');const details=element('details',null,'quote-overview');details.append(element('summary',quotes.length===2?'Supporting details from the quotes':'Supporting details from the quote'));const detailBody=element('div');detailBody.append(element('p','The plain-language details will appear here after the review.','fine'));details.append(detailBody);tools.append(details,savePanel(quotes,titles));result.append(tools);
  const actions=element('div',null,'quote-actions quote-result-navigation');actions.append(button(savedReview?'Back to quotes':'Edit the quote text',()=>{if(savedReview){savedReview=null;show('quoteStart');}else show('quoteForm');}));
  if(quotes.length===1&&savedReview)actions.append(button('Compare with another saved quote',()=>history.chooseComparison()));
  if(quotes.length===1&&!savedReview)actions.append(button('Add a quote to compare',()=>{comparing=true;update();show('quoteForm');}));result.append(actions);show('results');
  const fingerprint=JSON.stringify(quotes);
  try{
   let data=cache.get(fingerprint);
   if(!data){const response=await fetch('/api/quote-help',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({quotes,lookupOnly:Boolean(savedReview)&&!generate}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(70000)])});data=await response.json();if(!response.ok)throw Error(data.error||'Couldn’t finish the review.');if(data.needsReview){content.replaceChildren(element('h3','No saved AI review yet'),element('p','The quote text is saved. This older record does not have a saved review. Creating one uses AI; opening it afterward will reuse it.'),button('Create and save this review',()=>void review(true)));detailBody.replaceChildren(sourceDetails(quotes));return;}if(cache.size>=20)cache.delete(cache.keys().next().value);cache.set(fingerprint,data);}
   if(controller.signal.aborted||current!==revision)return;
   const view=buildQuoteReview(clarifyHadleySample(data,quotes));content.replaceChildren(view.content);detailBody.replaceChildren(view.table,sourceDetails(quotes));
   titles.push(...data.quotes.map(quote=>quote.title));
   const name=tools.querySelector('#newQuoteRepair');
   const projectNames=data.quotes.map(quote=>quote.project?.trim()).filter(Boolean);
   const firstProject=projectNames[0];
   if(name && !name.dataset.edited && firstProject){
    const sharedRoom=projectNames.length===2 && projectNames.every(project=>/three[- ]season room/i.test(project));
    name.value=(sharedRoom?'Three-season room':firstProject).slice(0,100);
   }
   caption.textContent=data.savedReview?'Saved AI review · No new AI request was used.':data.reviewSaved?'AI review saved to your account. Reopening it will not use AI again.':'AI review · This review could not be saved to your account. Keep this page open to avoid running it again.';
  }catch(error){
   if(controller.signal.aborted||current!==revision)return;
   const failure=element('section',null,'quote-review-error');failure.setAttribute('role','alert');failure.append(element('h3','We couldn’t finish the review'),element('p',error.name==='TimeoutError'?'This is taking longer than expected. Your quotes are still here. Try again in a moment.':error.message||'Your quote text is still here. Try again, or save it for later.'),button('Try the review again',()=>void review()));content.replaceChildren(failure);detailBody.replaceChildren(sourceDetails(quotes));
  }
 }
 byId('review').onclick=()=>{savedReview=null;void review();};update();
}
