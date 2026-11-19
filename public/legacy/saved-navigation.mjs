import {readRepairs, loadRepairs} from './repair-store.mjs';
const element=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
const date=value=>{const time=new Date(value);return Number.isNaN(time.getTime())?'':time.toLocaleDateString(undefined,{month:'short',day:'numeric'});};
export function mountSavedNavigation(root,options={}){
 if(!root)return ()=>{};
 const groups={};let disposed=false;let generation=0;let manual=[];let manualStorage='account';let selected=options.stage||'prepare';
 root.replaceChildren();root.classList.toggle('saved-stage-nav',!options.savedOnly);
 root.classList.toggle('saved-work-groups',!!options.savedOnly);
 root.classList.toggle('saved-shortcuts',!options.savedOnly);
 if(!options.savedOnly){
  const directory=element('div',undefined,'stage-group');
  const link=element('a','Find a contractor','stage-main');
  link.href='/contractors/';
  if(selected==='directory')link.setAttribute('aria-current','step');
  directory.append(link);root.append(directory);
 }
 const specs=[['prepare','Prepare for a call','Saved repair notes','/#prepare'],['quote','Review a quote','Saved quotes','/legacy/#quote'],['manual','My home records','Saved records','/legacy/#manual']];
 for(const [stage,title,label,href] of specs){
  const group=element('div',undefined,'stage-group');
  const primary=element(options.legacy&&stage!=='prepare'?'button':'a',undefined,'stage-main');
  if(primary.tagName==='A')primary.href=href;else{primary.type='button';primary.dataset.tab=stage;}
  primary.dataset.stage=stage;
  primary.textContent=title;
  if(stage==='prepare'&&options.onPrepare)primary.addEventListener('click',event=>{event.preventDefault();options.onPrepare();});
  const details=element('details',undefined,'saved-stage-menu');details.id='saved-'+stage;details.setAttribute('name','saved-stage-menus');
  const summary=element('summary');const count=element('span','…','saved-count');
  summary.append(element('span',label),count);summary.setAttribute('aria-label',label);
  const list=element('div',undefined,'saved-stage-list');list.append(element('p','Loading saved items…','saved-empty'));
  details.append(summary,list);
  details.addEventListener('toggle',()=>{if(details.open)for(const item of Object.values(groups))if(item.details!==details)item.details.open=false;});
  if(options.savedOnly)group.append(element('h3',label),list);
  else group.append(primary,details);root.append(group);groups[stage]={primary,details,list,count};
 }
 function select(stage){selected=stage;for(const [name,group] of Object.entries(groups)){if(name===selected)group.primary.setAttribute('aria-current','step');else group.primary.removeAttribute('aria-current');}}
 function row(group,title,subtitle,href){const link=element('a',undefined,'saved-record-link');link.href=href;link.append(element('strong',title),element('span',subtitle));group.list.append(link);}
 function render(error=''){
  const repairs=readRepairs();for(const group of Object.values(groups))group.list.replaceChildren();
  const calls=repairs.filter(record=>record.message||record.notes);
  groups.prepare.count.textContent=String(calls.length);
  for(const record of calls)row(groups.prepare,record.name,[record.trade,record.photoIds?.length?record.photoIds.length+' photo'+(record.photoIds.length===1?'':'s'):'',date(record.updated),record.storage==='browser'?'This browser':'Your account'].filter(Boolean).join(' · '),'/?repair='+encodeURIComponent(record.id));
  if(!calls.length)groups.prepare.list.append(element('p',error||'Save repair notes and photos here after you finish describing the problem.','saved-empty'));
  let quoteCount=0;
  for(const record of repairs){
   const versions=record.versions||[];
   if(versions.length>1)row(groups.quote,'Compare saved quotes · '+record.name,versions.length+' quotes · Choose two to compare','/legacy/?repair='+encodeURIComponent(record.id)+'&compare=choose#quote');
   for(const [index,version] of [...versions.entries()].reverse()){
    quoteCount++;row(groups.quote,record.name,[version.title||'Version '+(index+1),date(version.added),record.storage==='browser'?'This browser':'Your account'].filter(Boolean).join(' · '),'/legacy/?repair='+encodeURIComponent(record.id)+'&version='+(index+1)+'#quote');
   }
  }
  groups.quote.count.textContent=String(quoteCount);
  if(!quoteCount)groups.quote.list.append(element('p',error||'Your saved quote versions will appear here.','saved-empty'));
  groups.manual.count.textContent=String(manual.length);
  for(const record of [...manual].reverse())row(groups.manual,record.title,[record.source,manualStorage==='browser'?'This browser':'Your account'].filter(Boolean).join(' · '),'/legacy/?record='+encodeURIComponent(record.id)+'#manual');
  if(!manual.length)groups.manual.list.append(element('p','Saved equipment, warranties, and completed work will appear here.','saved-empty'));
 }
 async function refresh(){
  const current=++generation;let error='';
  await Promise.allSettled([
   loadRepairs().catch(()=>{error='Couldn’t load account records. Reopen this page to retry.';}),
   fetch('/api/home-manual',{cache:'no-store'}).then(async response=>{if(!response.ok)throw Error();const data=await response.json();if(current===generation&&data.enabled){manual=data.records||[];manualStorage='account';}}).catch(()=>{try{manual=JSON.parse(localStorage.getItem('repair-companion-v1')||'{}').records||[];manualStorage='browser';}catch{}}),
  ]);
  if(!disposed&&current===generation)render(error);
 }
 const changed=()=>{render();void refresh();};
 const stageChanged=event=>select(event.detail.stage);
 const manualChanged=event=>{manual=event.detail.records||[];manualStorage=event.detail.storage;render();};
 const reveal=()=>{groups.prepare.details.open=true;root.scrollIntoView({behavior:'smooth',block:'start'});};
 window.addEventListener('repair-records-changed',changed);window.addEventListener('manual-records-changed',manualChanged);window.addEventListener('repair-stage-changed',stageChanged);window.addEventListener('show-saved-messages',reveal);window.addEventListener('focus',refresh);window.addEventListener('storage',refresh);
 select(selected);void refresh();
 return ()=>{disposed=true;window.removeEventListener('repair-records-changed',changed);window.removeEventListener('manual-records-changed',manualChanged);window.removeEventListener('repair-stage-changed',stageChanged);window.removeEventListener('show-saved-messages',reveal);window.removeEventListener('focus',refresh);window.removeEventListener('storage',refresh);};
}
