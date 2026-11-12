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
const demo='Replace two living room outlets.\nTotal: $320. Labor and materials included.\nNo permit work included.';
const example='Three living room outlets don’t work. I have inspection notes and want to know who handles wall patching.';
let state={};
try{state=JSON.parse(localStorage.getItem('repair-companion-v1')||'{}')}catch{}
state.projects??={};state.records??=[];
let trade='Electrical',tab='prep';
let importRequest=0;
const project=()=>state.projects[trade]??={notes:'',quoteText:'',change:''};
function persist(){try{localStorage.setItem('repair-companion-v1',JSON.stringify(state));return true}catch{return false}}
function node(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el}
function open(stage){
 tab=stage;
 document.body.classList.toggle("quote-screen", stage==="quote"||stage==="manual");
 document.body.classList.toggle("companion-shell", stage==="quote"||stage==="manual");
 document.querySelector(".quote-hero h1").textContent=stage==="manual"?"Home Manual":"Review a quote";
 document.querySelector(".quote-hero-intro").hidden=stage!=="quote";
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
 for(const id of ['prep','quote','manual'])$(id).hidden=id!==tab;
 $('request').textContent=project().notes?'Your repair request: '+project().notes:'Add notes in Prepare for the call to keep your original request handy.';
 if(tab==='manual')showRecords();
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>open(b.dataset.tab));
function selectTrade(next){
 trade=next;
 importRequest++;
 $('fileStatus').textContent='';
 for(const b of $('trades').children)b.setAttribute('aria-pressed',String(b.textContent===trade));
 $('prepIntro').textContent='For '+trade.toLowerCase()+' work, have your repair notes and any photos or inspection documents you already have.';
 $('questions').replaceChildren(...[...data[trade],fee].map(x=>node('li',x[2])));
 for(const id of ['notes','quoteText','change'])$(id).value=project()[id];
 $('changes').replaceChildren();open(tab);
 document.dispatchEvent(new Event('quote-trade-change'));
}
for(const name of Object.keys(data)){const b=node('button',name);b.onclick=()=>selectTrade(name);$('trades').append(b)}
for(const id of ['notes','quoteText','change'])$(id).oninput=()=>{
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
function loadExample(stage){projectForExample();open(stage)}
function projectForExample(){state.projects.Electrical={notes:example,quoteText:demo,change:'Add replacement of the third living room outlet for $150. No change to schedule.'};persist();selectTrade('Electrical')}
$('sample').onclick=()=>loadExample('prep');$('continue').onclick=()=>open('quote');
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
function showRecords(){
 const activeRepair=$('recordFilter').value;
 $('recordFilters').hidden=!state.records.length||(!activeRepair&&!state.records.some(record=>record.repair));
 renderManual(state.records,r=>{
  state.records=state.records.filter(item=>item!==r);
  persist();
  showRecords();
 },activeRepair);
}
$('record').onsubmit=e=>{
 e.preventDefault();
 const r=Object.fromEntries(new FormData(e.currentTarget));
 if(!r.title.trim()){$('saveStatus').textContent='Enter a title for the record.';return}
 state.records.push(r);const saved=persist();e.currentTarget.reset();
 $('recordFilter').value=r.repair; $('recordRepair').value=r.repair;
 $('saveStatus').textContent=saved?'Record saved in this browser.':'Record added for this session. Browser storage was unavailable.';showRecords();
};
const initialTrade=new URLSearchParams(location.search).get('trade');
if(location.hash === "#quote") tab='quote';
if(location.hash === "#manual") tab='manual';
selectTrade(Object.hasOwn(data,initialTrade)?initialTrade:'Electrical');
try { const callNotes=localStorage.getItem('dlba-call-'+trade); if(callNotes){project().notes=callNotes;$('notes').value=callNotes;persist();} } catch {}

document.querySelector('[data-tab="prep"]').onclick=()=>{location.href="/"};

import('./quote-examples.mjs').then(({setupQuoteExamples})=>setupQuoteExamples());
