import {readRepairs} from "./repair-store.mjs";
import {renderManual} from "./home-manual.mjs";
'use strict';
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
let trade='Electrical',tab=location.hash==='#manual'?'manual':'quote';
let importRequest=0;
const project=()=>state.projects[trade]??={notes:'',quoteText:'',change:''};
function persist(){try{localStorage.setItem('repair-companion-v1',JSON.stringify(state));return true}catch{return false}}
function node(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el}
function open(stage){
 tab=stage;
 document.querySelector(".quote-hero h1").textContent=stage==="manual"?"Home Manual":"Review a quote";
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
 // The #quote URL selects the stage without a matching scroll anchor.
 $('quote-panel').hidden=tab!=='quote';
 $('manual').hidden=tab!=='manual';
 $('request').textContent=project().notes?'Your repair request: '+project().notes:'Add notes in Prepare for the call to keep your original request handy.';
 if(tab==='manual')void loadManual();
}
document.querySelectorAll('[data-tab]').forEach(button=>button.onclick=()=>{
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
 if(id==='quoteText'){importRequest++;$('fileStatus').textContent='';}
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
const manualSave = manualForm.querySelector('button');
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
   : "Couldn’t load saved records. Open Home Manual again to retry.";
 }
 updateManualControls();
 showRecords();
}

function showRecords() {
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
}

let pendingManualRecord;
manualForm.onsubmit = async event => {
 event.preventDefault();
 if (savingManual || !["cloud","local"].includes(manualMode)) return;
 const input = Object.fromEntries(new FormData(manualForm));
 if (!input.title.trim()) { $('saveStatus').textContent = "Enter a title for the record."; return; }
 const fingerprint = JSON.stringify(input);
 const record = {...input,id:pendingManualRecord?.fingerprint === fingerprint ? pendingManualRecord.id : crypto.randomUUID()};
 pendingManualRecord = {fingerprint,id:record.id};
 savingManual = true;
 updateManualControls();
 try {
  if (manualMode === "cloud") {
   const result = await manualApi("POST",record);
   cloudRecords = [...cloudRecords.filter(item => item.id !== result.record.id),result.record];
   $('saveStatus').textContent = "Record saved to your account.";
  } else {
   state.records.push(record);
   $('saveStatus').textContent = persist() ? "Record saved in this browser." : "Record saved for this session.";
  }
  pendingManualRecord = undefined;
  manualForm.reset();
  $('recordFilter').value = record.repair;
  $('recordRepair').value = record.repair;
 } catch (error) {
  $('saveStatus').textContent = error.message || "Couldn’t save the record. Try again.";
 } finally {
  savingManual = false;
  updateManualControls();
  showRecords();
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
const initialTrade=new URLSearchParams(location.search).get('trade');
selectTrade(Object.hasOwn(data,initialTrade)?initialTrade:'Electrical');
try { const callNotes=localStorage.getItem('dlba-call-'+trade); if(callNotes){project().notes=callNotes;persist();} } catch {}


import('./quote-examples.mjs').then(({setupQuoteExamples})=>setupQuoteExamples());
