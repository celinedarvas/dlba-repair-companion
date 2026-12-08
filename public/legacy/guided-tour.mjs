import {demoQuoteName,demoQuoteText,demoQuoteReview} from './demo-example.mjs';
import {buildQuoteReview,sourceDetails} from './quote-review-view.mjs';
const entry=new URLSearchParams(location.search).get('tour');
const routes={home:'/contractor-hub',directory:'/contractors/',call:'/contractor-hub',quote:'/legacy/',records:'/legacy/'};
const sections=['Find a contractor','Prepare for a call','Review a quote','My home records'];
const notices={directory:'.directory-trust',call:'.utility-read-first',quote:'.quote-signing-warning'};
const stepLists={
 home:[['[data-tour=directory]','Select Find a contractor to begin.']],
 directory:[
  ['#tradeFilter','Choose Plumbing to see contractors for the kitchen sink repair.'],
  ['#map','The contractor pins show office locations. Select a pin to see the business, or use Show on map on a listing. Check the service area before choosing who to contact.'],
  ['#homeSearch','Find my house lets you put your address on the map and compare locations. You don’t need to enter your own address for this demo. Select Preview a sample house to try it.'],
  ['#map','This pin marks a sample house location. In your own repair, the house pin would show the address you entered. Office pins help you compare locations, but you still need to confirm each contractor’s service area.'],
  ['.contractor-list','These ratings come from homeowner reviews. Reviewers confirm they hired the contractor. Ratings are not independently verified. Owner community access requires the DLBA owner login.'],
  ['.contractor-list','Open homeowner reviews to read what work was done and how it went. Verified owners can read reviews. A callback number appears only if the reviewer chose to share it with verified owners.'],
  ['.contractor-list','Use the contractor’s listed number to call, or open their website or Google Maps. Text homeowner reference contacts a reviewer who chose to share a number. This demo won’t place calls or open messages.'],
 ],
 call:[['[data-tour=photo]','Open the sample repair photo. In your own repair, you would upload a photo from your phone or computer.'],['[data-tour=photo-review]','The sample photo and description are ready. Select Review photo + description.'],['.record-message','This is the same notes layout used by the product. Read what the photo may show, what you noticed, and what to have checked in person.']],
 quote:[
  ['#oneQuoteMode','Start with one quote for the kitchen sink repair.'],
  ['#ownQuote1','For your own review, upload the contractor’s quote file. You don’t need to upload anything for this demo. Select See sample review to continue.'],
  ['#results .quote-consolidated-summary','Start with the overall takeaway: what the $225 covers and what you should clarify before deciding.'],
  ['#results .quote-grouped-facts > section:nth-child(1)','Benefits explain what this quote includes, such as parts, labor, leak testing, and cleanup.'],
  ['#results .quote-grouped-facts > section:nth-child(2)','Concerns point out missing terms and possible extra costs. Here, the schedule, warranty, and approval of extra work need clarification.'],
  ['#results .quote-compact-fit','When this could be a good fit explains whether the proposed work fits your repair. A plumber still needs to confirm the source of the leak.'],
  ['#results .quote-signing-questions','These are follow-up questions you can ask the contractor. Each one explains why the answer matters.'],
 ],
 records:[['#manual details:has(#record) > summary','Open Add a home record. We’ll fill in sample repair details.'],['#record button[type=submit]','Read the sample repair details, then select Save record to finish this practice flow.']],
};
const handoffs={directory:['call','#prepare'],call:['quote','#quote'],quote:['records','#manual']};
if(Object.hasOwn(routes,entry)&&location.pathname===routes[entry]){
 const module=await import('./vendor/driver/driver.mjs').catch(()=>null);
 let phase=entry==='home'?'navigation':'step',pendingPage='directory',step=0,active=null,oldDescription='',noticeRead=false,complete=false;
 let continueAction=null,demoHomePreviewed=false;
 const panel=document.createElement('aside');panel.className='guided-tour-panel';panel.setAttribute('aria-label','Guided demo');
 const title=document.createElement('strong'),instruction=document.createElement('p'),nextButton=document.createElement('button'),exit=document.createElement('a');
 instruction.id='guided-tour-instruction';instruction.setAttribute('aria-live','polite');
 nextButton.type='button';nextButton.className='hub-tour-continue';nextButton.hidden=true;nextButton.onclick=()=>continueAction?.();
 exit.href='/contractor-hub/';exit.textContent='Exit demo';exit.className='hub-tour-exit';
 panel.append(title,instruction,nextButton,exit);document.body.append(panel);
 const spotlight=module?.driver({animate:false,overlayOpacity:.48,stagePadding:18,stageRadius:5,allowClose:false,allowKeyboardControl:false,overlayClickBehavior:'none',showButtons:[],popoverClass:'hub-tour-popover',onPopoverRender({wrapper}){
  if(continueAction){const b=document.createElement('button');b.type='button';b.className='hub-tour-continue';b.textContent=nextButton.textContent;b.onclick=()=>continueAction?.();wrapper.append(b);}
  wrapper.append(exit.cloneNode(true));
 }});
 const observer=new MutationObserver(()=>requestAnimationFrame(sync));
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','class','disabled']});
 function unmark(){if(!active)return;active.classList.remove('guided-tour-target');if(oldDescription)active.setAttribute('aria-describedby',oldDescription);else active.removeAttribute('aria-describedby');active=null;}
 function show(target,heading,description,buttonLabel='',action=null){
  if(target===active)return;unmark();active=target;oldDescription=target.getAttribute('aria-describedby')||'';
  continueAction=action;nextButton.hidden=!action;nextButton.textContent=buttonLabel;title.textContent=heading;instruction.textContent=description;
  target.classList.add('guided-tour-target');target.setAttribute('aria-describedby',[oldDescription,instruction.id].filter(Boolean).join(' '));
  if(spotlight){spotlight.highlight({element:target,popover:{title:heading,description,side:'bottom',align:'start'}});panel.hidden=true;}
  else{panel.hidden=false;target.scrollIntoView({block:'center'});}
  if(target.matches('a,button,select,summary'))target.focus({preventScroll:true});
 }
 function move(page,hash=''){location.assign(routes[page]+'?tour='+page+hash);}
 function advance(){unmark();step++;requestAnimationFrame(sync);}
 function stageTitle(){return 'Guided demo · '+(entry==='home'?'Home':sections[['directory','call','quote','records'].indexOf(entry)]);}
 function showNavigation(page){
  pendingPage=page;phase='navigation';
  const index=['directory','call','quote','records'].indexOf(page);
  const label=sections[index];
  const tab=[...document.querySelectorAll('.hub-nav a')].find(link=>link.textContent.trim()===label);
  if(!tab?.getClientRects().length)return;
  const prompt=page==='directory'?'Now, let’s find a contractor. Click “Find a contractor” above to continue.':page==='call'?'Now, let’s prepare for a call. Click “Prepare for a call” above to continue.':page==='quote'?'Now, let’s review a quote. Click “Review a quote” above to continue.':'Now, let’s keep a home record. Click “My home records” above to continue.';
  show(tab,'Guided demo',prompt);
 }
 function handoff(){showNavigation(handoffs[entry][0]);}
 function sync(){
  if(complete)return;
  if(phase==='navigation'){showNavigation(pendingPage);return;}
  const notice=notices[entry]&&document.querySelector(notices[entry]);
  if(!noticeRead&&notice){if(!notice.getClientRects().length)return;show(notice,stageTitle(),'Read this notice before continuing.','Continue',()=>{noticeRead=true;unmark();sync();});return;}
  const [selector,prompt]=stepLists[entry][step]||[];if(!selector)return;
  let control=document.querySelector(selector);let description=prompt;
  if(entry==='directory'){
   if(step===3&&!demoHomePreviewed&&document.body.dataset.directoryMapReady==='true'){
    demoHomePreviewed=true;document.dispatchEvent(new Event('hub-demo-home-location'));
   }
   if(step===4){
    const rating=document.querySelector('#contactList .homeowner-rating');
    control=rating?.closest('.contact-card')||document.querySelector('.directory-guidance');
    if(!rating)description='Listings show stars when homeowners have rated the contractor. No ratings are visible in this filter right now. Reviewers confirm they hired the contractor. Owner community access requires the DLBA owner login.';
   }
   if(step===5){
    const review=document.querySelector('#contactList .contractor-references');
    if(review&&!review.open)review.open=true;
    control=review||document.querySelector('#recommendBusiness > summary');
    if(!review)description='Homeowners can rate a contractor they hired and describe the work here. Callback numbers are hidden from the public and contractors; only approved owners can see numbers shared with that group. No reviews are visible in this filter right now.';
   }
   if(step===6)control=document.querySelector('#contactList .contact-actions')||document.querySelector('.directory-guidance');
  }
  if(!control?.getClientRects().length)return;
  if(entry==='call'&&document.body.dataset.tourReactReady!=='true')return;
  if(entry==='quote'&&step===0&&!control.onclick)return;
  if(entry==='quote'&&step===1)prepareUpload();
  let label='',action=null;
  if(entry==='directory'&&step>0){label=step===1?'Next: Find my house':step===2?'Preview a sample house':step===3?'Next: Homeowner ratings':step===4?'Next: Homeowner reviews':step===5?'Next: Contact options':'Continue';action=step===6?handoff:advance;}
  if(entry==='call'&&step===2){label='Continue';action=handoff;}
  if(entry==='quote'&&step===1){label='See sample review';action=showSampleReview;}
  if(entry==='quote'&&step>=2){label=step===2?'Next: Benefits':step===3?'Next: Concerns':step===4?'Next: Good fit':step===5?'Next: Contractor questions':'Continue';action=step===6?handoff:advance;}
  if(entry==='records'&&step===1)control.disabled=false;
  show(control,stageTitle(),description,label,action);
 }
 function prepareUpload(){
  if(document.querySelector('#ownQuote1').classList.contains('guided-tour-upload'))return;
  document.querySelector('#ownQuote1').classList.add('guided-tour-upload');
  document.querySelector('#quoteForm > .fine').textContent='This demo shows a prepared sample review. No file is uploaded and no AI request is made.';
  document.querySelector('#fileHelp').textContent='Upload a quote here when reviewing your own repair. No upload is needed for the demo.';
  document.querySelector('#quoteFile').disabled=true;
  document.querySelector('#quoteText').hidden=true;document.querySelector('label[for=quoteText]').hidden=true;document.querySelector('#quoteSource1').hidden=true;document.querySelector('#review').hidden=true;
 }
 function showSampleReview(){
  const results=document.querySelector('#results');document.querySelector('#quoteForm').hidden=true;
  const rendered=buildQuoteReview(demoQuoteReview);
  results.replaceChildren(rendered.content,sourceDetails([{label:'Sample: '+demoQuoteName,text:demoQuoteText}]));results.hidden=false;
  unmark();step=2;requestAnimationFrame(sync);
 }
 function block(e){e.preventDefault();e.stopImmediatePropagation();}
 function example(heading,...lines){const s=document.createElement('section');s.className='notice guided-tour-example';const h=document.createElement('h3');h.textContent=heading;s.append(h);for(const line of lines){const p=document.createElement('p');p.textContent=line;s.append(p);}return s;}
 function finish(){
  complete=true;observer.disconnect();unmark();spotlight?.destroy();panel.hidden=false;nextButton.hidden=true;
  const card=example('Kitchen sink drain repair · Demo complete','You practiced finding a contractor, preparing a call with a photo, reading a sample quote review, and keeping a home record. No sample notes, quotes, or records were saved to your account.');
  document.querySelector('#records').prepend(card);card.tabIndex=-1;card.scrollIntoView({block:'center'});card.focus({preventScroll:true});
  title.textContent='Demo complete';instruction.textContent='Try these steps with your own repair when you’re ready.';exit.textContent='Back to Contractor Hub';
 }
 document.addEventListener('quote-tools-ready',sync);document.addEventListener('tour-react-ready',sync);document.addEventListener('submit',block,true);
 document.addEventListener('directory-map-ready',sync);
 document.addEventListener('change',e=>{
  if(entry==='directory'&&step===0&&e.target===active&&active.value==='Plumbing'){
   advance();return;
  }
 },true);
 document.addEventListener('click',e=>{
  if(e.target.closest?.('.hub-tour-exit,.hub-tour-continue'))return;
  if(phase==='navigation'){
   block(e);if(active?.contains(e.target)){const hash=pendingPage==='call'?'#prepare':pendingPage==='quote'?'#quote':pendingPage==='records'?'#manual':'';move(pendingPage,hash);}
   return;
  }
  if(entry==='directory'&&e.target.closest?.('a[href^="tel:"],a[href^="sms:"],a[target="_blank"]')){block(e);return;}
  if(entry==='quote'&&step>=2&&e.target.closest?.('.quote-copy-all,summary'))return;
  if(entry==='call'&&step===2&&e.target.closest?.('.message-tools button,.original-notes summary'))return;
  if(!active?.contains(e.target)||complete){block(e);return;}
  if(entry==='home'){block(e);move('directory');return;}
  if(entry==='directory')return;
  if(entry==='call'){
   block(e);if(step===0){document.dispatchEvent(new Event('hub-demo-photo'));advance();}
   else if(step===1){document.dispatchEvent(new Event('hub-demo-review-photo'));advance();}return;
  }
  if(entry==='quote'){
   if(step===0){if(!active.onclick){block(e);return;}requestAnimationFrame(advance);return;}
   block(e);return;
  }
  if(entry==='records'){
   block(e);if(step===0){active.parentElement.open=true;const form=document.querySelector('#record');form.elements.title.value='Kitchen sink drain repair';form.elements.source.value='Contractor work';form.elements.who.value='Demo Plumbing (fictional)';form.elements.warranty.value='';form.elements.notes.value='Drain trap replaced. Total paid: $225. Warranty still needs confirmation from the plumber.';advance();}else finish();
  }
 },true);
 sync();
}
