import {readRepairs, loadRepairs} from "./repair-store.mjs";
import {renderManual} from "./home-manual.mjs?v=record-setup-1";
'use strict';
import {mountSavedNavigation} from './saved-navigation.mjs?v=home-records-1';
mountSavedNavigation(document.querySelector('.companion-steps'),{stage:location.hash==='#manual'?'manual':'quote',legacy:true});
try { await loadRepairs(); } catch {}
const $=id=>document.getElementById(id);
const data={
 Electrical:[['Outlets',/outlets?|receptacles?/i,'Which outlets are included, and where are they located?'],['Permit and inspection',/permits?|inspections?/i,'If a permit or inspection is needed, who handles it and is it included?'],['Wall patching',/patch|drywall|wall repair/i,'If you open a wall, who will patch it afterward?']],
 Plumbing:[['Pipes and fixtures',/pipes?|fixtures?|drains?|valves?/i,'Which pipes, drains, or fixtures will you repair or replace?'],['Access and cleanup',/access|cleanup|patch|disposal/i,'Who handles access, patching, and cleanup?'],['Testing',/test|pressure|leaks?/i,' How will you confirm the repair fixed the problem?']],
 'Heating and cooling':[['Equipment',/model|furnace|boiler|heat pump|air condition/i,'What equipment or model will you repair or install?'],['Removal and startup',/remov|disposal|startup|test/i,'Does the quote include removal and startup testing?'],['Warranty',/warranty|guarantee/i,'What parts and labor warranties are included?']]
};
const fee=['Visit fee',/visit fee|diagnostic fee|service call|assessment fee/i,'Do you charge for the visit, and does that fee go toward the work?'];
let state={};
try{state=JSON.parse(localStorage.getItem('repair-companion-v1')||'{}')}catch{}
state.projects??={};state.records??=[];
// New quote entries start blank. Saved quotes stay available in the stage menu.
for(const draft of Object.values(state.projects)){draft.quoteText='';draft.change='';}
let trade='Electrical',tab=location.hash==='#manual'?'manual':'quote';
let importRequest=0;
const project=()=>state.projects[trade]??={notes:'',quoteText:'',change:''};
function persist(){try{localStorage.setItem('repair-companion-v1',JSON.stringify(state));return true}catch{return false}}
function node(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el}
function open(stage){
 tab=stage;
 document.querySelector(".quote-hero h1").textContent=stage==="manual"?"My home records":"Review a quote";
 document.querySelector(".quote-hero p").textContent=stage==="manual"?"Keep repair notes, quotes, warranties, and permits together.":"Understand the price, what is included, and what to ask before deciding.";
 document.querySelectorAll('.hub-nav [data-tab]').forEach(link=>{if(link.dataset.tab===tab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
 // The #quote URL selects the stage without a matching scroll anchor.
 $('quote-panel').hidden=tab!=='quote';
 $('manual').hidden=tab!=='manual';
 $('request').textContent=project().notes?'Your repair request: '+project().notes:'Add notes in Prepare for the call to keep your original request handy.';
 window.dispatchEvent(new CustomEvent('repair-stage-changed',{detail:{stage}}));
 if(tab==='manual')void loadManual();
}
document.querySelectorAll('[data-tab]').forEach(button=>button.onclick=event=>{
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 const stage=button.dataset.tab;
 if(location.hash!==`#${stage}`) history.pushState(null,'',`#${stage}`);
 open(stage);
});
window.addEventListener('hashchange',()=>open(location.hash==='#manual'?'manual':'quote'));
function selectTrade(next){
 trade=next;
 importRequest++;
 $('fileStatus').textContent='';
 for(const b of $('trades').children)b.setAttribute('aria-pressed',String(b.textContent===trade));
 for(const id of ['quoteText','change'])$(id).value=project()[id];
 $('changes').replaceChildren();open(tab);
 document.dispatchEvent(new Event('quote-trade-change'));
}
for(const name of Object.keys(data)){const b=node('button',name);b.onclick=()=>selectTrade(name);$('trades').append(b)}
for(const id of ['quoteText','change'])$(id).oninput=()=>{
 if(id==='quoteText'){importRequest++;$('quoteText').dataset.fileName='';$('fileStatus').textContent='';}
 project()[id]=$(id).value;persist();
 $('results').replaceChildren();$('changes').replaceChildren();
};
$('quoteFile').onchange=async event=>{
 const file=event.target.files[0];
 event.target.value='';
 if(!file)return;
 const request=++importRequest;
 const status=$('fileStatus');
 status.textContent='Reading '+file.name+'…';
 try{
  const {readQuoteFile}=await import('./quote-file.mjs');
  const text=await readQuoteFile(file, status, () => request === importRequest);
  if(request!==importRequest)return;
  $('quoteText').value=text;
  $('quoteText').oninput();
  $('quoteText').dataset.fileName=file.name;
  status.textContent='Imported '+file.name+'. Check the extracted text, then review or compare it.';
 }catch(error){
  if(request===importRequest)status.textContent=error.message||'Could not read the file. You can paste the quote below.';
 }
};
function findings(text,rules,target){
 const lines=text.split(/\n|(?<=\.)\s+/).filter(x=>x.trim());
 for(const [label,re,question] of rules){
  const line=lines.find(x=>re.test(x));
  const status=!line?'Ask contractor':/\b(excluded|not included|no\b|by owner)\b/i.test(line)?'Possible exclusion':'Mentioned · confirm scope';
  const card=node('div','','finding');
  card.append(node('strong',label+' · '+status));
  if(line)card.append(node('blockquote',line));
  card.append(node('div',question));target.append(card);
 }
}
$('review').onclick=()=>{
 const text=project().quoteText.trim(),out=$('results');out.replaceChildren();
 if(!text){out.append(node('p','Paste a quote first.'));return}
 out.append(node('h3','What to confirm before signing'));
 if(trade==='Electrical'&&/\b(three|3)\b/i.test(project().notes)&&/\b(two|2) (living room )?outlets?\b/i.test(text))
  out.append(node('p','Your notes mention three outlets. The quote mentions two. Ask whether the third outlet is included.','finding'));
 findings(text,[...data[trade],fee,['Payment and price',/\$|deposit|payment/i,'What is the total and when are payments due?']],out);
};
$('compare').onclick=()=>{
 const out=$('changes');out.replaceChildren();
 if(!project().quoteText.trim()||!project().change.trim()){out.append(node('p','Add both the original quote and the proposed change.'));return}
 for(const [title,value] of [['Original quote',project().quoteText],['Proposed change',project().change]]){out.append(node('strong',title),node('blockquote',value))}
 out.append(node('p','Ask what work is being added or removed, how the total and schedule change, and whether the original exclusions still apply.'));
};
for (const repair of readRepairs()) {
 const option=node('option',repair.name);
 option.value=repair.id;
 $('recordFilter').append(option);
}
$('recordFilter').onchange=()=>{
 $('recordRepair').value=$('recordFilter').value;
 showRecords();
};
let manualMode = "loading";
let cloudRecords = [];
let manualRequest = 0;
let savingManual = false;
const manualForm = $('record');
const manualSave = manualForm.querySelector('button[type=submit]');
const importManual = $('importManualRecords');

async function manualApi(method = "GET", record) {
 const url = "/api/home-manual" + (method === "DELETE" ? "?" + new URLSearchParams({id:record.id}) : "");
 const response = await fetch(url, {
  method,
  ...(method === "POST" ? {headers:{"Content-Type":"application/json"},body:JSON.stringify(record)} : {}),
 });
 const result = await response.json();
 if (!response.ok) throw Object.assign(new Error(result.error || "Saved records are unavailable."), {status:response.status});
 return result;
}

function updateManualControls() {
 manualSave.disabled = savingManual || !["cloud","local"].includes(manualMode);
 importManual.hidden = manualMode !== "cloud" || !state.records.some(record => !cloudRecords.some(saved => saved.id === record.id));
 importManual.disabled = savingManual;
 $('manualSignIn').hidden = manualMode !== "signin";
}

async function loadManual() {
 if (savingManual) { showRecords(); return; }
 const current = ++manualRequest;
 manualMode = "loading";
 updateManualControls();
 $('manualStorageStatus').textContent = "Loading your records…";
 try {
  const result = await manualApi();
  if (current !== manualRequest) return;
  manualMode = result.enabled ? "cloud" : "local";
  cloudRecords = result.records ?? [];
  $('manualStorageStatus').textContent = result.enabled
   ? "Records saved to your account are available on your other devices."
   : "Records are saved in this browser.";
 } catch (error) {
  if (current !== manualRequest) return;
  manualMode = error.status === 401 ? "signin" : "error";
  $('manualStorageStatus').textContent = error.status === 401
   ? "Sign in to load your saved records."
   : "Couldn’t load saved records. Open My home records again to retry.";
 }
 updateManualControls();
 showRecords();
}

$('homePreviewButton').onclick=()=>{
 const email=$('homeReminderEmail'),phone=$('homeReminderPhone');
 const {title,warranty,permitDue}=manualForm.elements;
 const dates=[warranty.value && 'Warranty ends '+warranty.value,permitDue.value && 'Permit or inspection is due '+permitDue.value].filter(Boolean);
 $('homeReminderMessage').textContent=dates.length
  ? 'Demo for '+([email.value.trim(),phone.value.trim()].filter(Boolean).join(' and ')||'a sample recipient')+'. Contractor Hub reminder for '+(title.value.trim()||'your home record')+'. '+dates.join('. ')+'.'
  : 'Enter a warranty or permit date above to preview a reminder.';
};

const attachmentInput=$('homeRecordAttachment');
function recordAttachmentUrl(record){
 return '/api/repair-photos?'+new URLSearchParams({repair:record.id,photo:record.attachmentId});
}

function showRecords({savedId}={}) {
 window.dispatchEvent(new CustomEvent("manual-records-changed",{detail:{records:manualMode==="cloud"?cloudRecords:state.records,storage:manualMode==="cloud"?"account":"browser"}}));
 const activeRepair = $('recordFilter').value;
 const records = manualMode === "cloud" ? cloudRecords : state.records;
 $('recordFilters').hidden = !records.length || (!activeRepair && !records.some(record => record.repair));
 renderManual(records, async record => {
  if (savingManual || !["cloud","local"].includes(manualMode)) return;
  if (manualMode === "local") {
   state.records = state.records.filter(item => item !== record);
   persist();
   showRecords();
   return;
  }
  savingManual = true;
  updateManualControls();
  try {
   if(record.attachmentId){
    const response=await fetch(recordAttachmentUrl(record),{method:'DELETE'});
    if(!response.ok)throw Error('Couldn’t remove the attachment.');
   }
   await manualApi("DELETE",record);
   cloudRecords = cloudRecords.filter(item => item.id !== record.id);
   state.records = state.records.filter(item => item.id !== record.id);
   persist();
   $('saveStatus').textContent = "Record removed.";
  } catch {
   $('saveStatus').textContent = "Couldn’t remove the record. Try again.";
  } finally {
   savingManual = false;
   updateManualControls();
   showRecords();
  }
 }, activeRepair);
 const target=savedId || new URLSearchParams(location.search).get('record');
 if(target){
  const card=document.getElementById('manual-record-'+target);
  if(card && !$('manual').hidden){
   const reminder=savedId && card.querySelector('[data-calendar-reminder] h4');
   const focus=reminder || card;
   focus.tabIndex=-1;
   requestAnimationFrame(()=>{focus.scrollIntoView({block:'center'});focus.focus({preventScroll:true});});
  }
 }
}

let pendingManualRecord;
manualForm.onsubmit = async event => {
 event.preventDefault();
 if (savingManual || !["cloud","local"].includes(manualMode)) return;
 const input = Object.fromEntries(new FormData(manualForm));
 if (!input.title.trim()) { $('saveStatus').textContent = "Enter a title for the record."; return; }
 const file=attachmentInput.files[0];
 const formats={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
 if(file && (manualMode!=='cloud' || !formats[file.type] || file.size>5*1024*1024)){
  $('saveStatus').textContent=manualMode!=='cloud'?'Sign in to attach a file.':'Choose a JPG, PNG, or WebP file up to 5 MB.';
  return;
 }
 const fingerprint = JSON.stringify([input,file && [file.name,file.size,file.lastModified]]);
 const record = {...input,id:pendingManualRecord?.fingerprint === fingerprint ? pendingManualRecord.id : crypto.randomUUID()};
 if(file)record.attachmentId=pendingManualRecord?.fingerprint===fingerprint && pendingManualRecord.attachmentId
  ? pendingManualRecord.attachmentId : 'whole-house_'+crypto.randomUUID()+'.'+formats[file.type];
 pendingManualRecord = {fingerprint,id:record.id,attachmentId:record.attachmentId};
 let savedId;
 savingManual = true;
 updateManualControls();
 try {
  if (manualMode === "cloud") {
   if(file){
    const upload=await fetch(recordAttachmentUrl(record),{method:'POST',headers:{'Content-Type':file.type},body:file});
    if(!upload.ok)throw Error((await upload.json()).error || 'Couldn’t attach the image.');
   }
   const result = await manualApi("POST",record);
   cloudRecords = [...cloudRecords.filter(item => item.id !== result.record.id),result.record];
   $('saveStatus').textContent = "Record saved to your account.";
  } else {
   state.records.push(record);
   $('saveStatus').textContent = persist() ? "Record saved in this browser." : "Record saved for this session.";
  }
  savedId = record.id;
  pendingManualRecord = undefined;
  manualForm.reset();
  $('homeReminderMessage').textContent='';
  manualForm.closest("details").open = false;
  $('recordFilter').value = record.repair;
  $('recordRepair').value = record.repair;
 } catch (error) {
  $('saveStatus').textContent = error.message || "Couldn’t save the record. Try again.";
 } finally {
  savingManual = false;
  updateManualControls();
  showRecords({savedId});
 }
};

importManual.onclick = async () => {
 if (savingManual || manualMode !== "cloud") return;
 for (const record of state.records) record.id ||= crypto.randomUUID();
 if (!persist()) { $('saveStatus').textContent = "Couldn’t prepare your browser records to copy."; return; }
 savingManual = true;
 updateManualControls();
 try {
  for (const record of state.records) {
   if (cloudRecords.some(saved => saved.id === record.id)) continue;
   const result = await manualApi("POST",record);
   cloudRecords.push(result.record);
  }
  $('saveStatus').textContent = "Browser records copied to your account.";
 } catch {
  $('saveStatus').textContent = "Some records couldn’t be copied. Try again to copy the remaining records.";
 } finally {
  savingManual = false;
  updateManualControls();
  showRecords();
 }
};
const linkedRepair=readRepairs().find(item=>item.id===new URLSearchParams(location.search).get('repair'));
if(linkedRepair){$('recordFilter').value=linkedRepair.id;$('recordRepair').value=linkedRepair.id;}
const initialTrade=new URLSearchParams(location.search).get('trade')||linkedRepair?.trade;
selectTrade(Object.hasOwn(data,initialTrade)?initialTrade:'Electrical');
try { const callNotes=linkedRepair?.notes||localStorage.getItem('dlba-call-'+trade); if(callNotes){project().notes=callNotes;persist();} } catch {}


import('./quote-examples.mjs?v=simple-quote-actions-2').then(({setupQuoteExamples})=>{setupQuoteExamples();document.dispatchEvent(new Event('quote-tools-ready'));});

const rehabCostRetry = $('rehabCostRetry');
const rehabCostStatus = $('rehabCostStatus');
const rehabCostTable = $('rehabCostTable');
const dollars = new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",maximumFractionDigits:0});
let loadingRehabCosts = false;
async function loadRehabCosts() {
 if (loadingRehabCosts) return;
 rehabCostRetry.hidden = true;
 loadingRehabCosts = true;
 rehabCostStatus.textContent = "Loading survey results…";
 try {
  const response = await fetch("/api/rehab-cost-summary");
  if (!response.ok) throw new Error("Summary unavailable");
  const {rows} = await response.json();
  const labels = {"DIY only":"DIY only","Contractor only":"Contractor only",Both:"DIY and contractor"};
  rehabCostTable.tBodies[0].replaceChildren(...rows.map(row => {
   const tr = node("tr");
   const approach = node("th",labels[row.approach]);
   approach.scope = "row";
   const range = row.lower_quartile_usd == null || row.upper_quartile_usd == null
    ? "Unavailable"
    : dollars.format(row.lower_quartile_usd) + " to " + dollars.format(row.upper_quartile_usd);
   tr.append(approach,node("td",dollars.format(row.median_cost_usd)),node("td",range),node("td",String(row.sample_size)));
   return tr;
  }));
  rehabCostTable.hidden = !rows.length;
  rehabCostStatus.textContent = rows.length ? "" : "No survey results are available.";
 } catch {
  rehabCostTable.hidden = true;
  rehabCostStatus.textContent = "Couldn’t load the survey results.";
  rehabCostRetry.hidden = false;
 } finally {
  loadingRehabCosts = false;
 }
}
rehabCostRetry.addEventListener("click", loadRehabCosts);
void loadRehabCosts();
