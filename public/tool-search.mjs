import {findTools} from './tool-catalog.mjs';
export function mountToolSearch(host){
 if(!host||host.dataset.searchMounted==='true')return;
 host.dataset.searchMounted='true';
 const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 const details=host.querySelector('.hub-tool-search')||el('details');details.className='hub-tool-search';
 const summary=el('summary');const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('width','20');icon.setAttribute('height','20');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','2');icon.setAttribute('aria-hidden','true');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0');icon.append(path);summary.append(icon,el('span','Find a tool'));
 const panel=el('div');panel.className='hub-search-panel';
 const label=el('label','What do you need help with?');const input=el('input');input.type='search';input.placeholder='Try plumbing, budget, or warranty';label.append(input);
 const count=el('p');count.setAttribute('role','status');
 const list=el('ul');const hint=el('p','Searches tools in this prototype. Your private records are not searched.');hint.className='hub-search-hint';
 const close=el('button','Close search');close.type='button';close.onclick=()=>{details.open=false;details.querySelector('summary').focus()};
 panel.append(label,count,list,hint,close);if(!details.querySelector('summary'))details.append(summary);details.append(panel);if(!details.parentElement)host.append(details);
 function render(){const matches=findTools(input.value);count.textContent=input.value.trim()?matches.length+(matches.length===1?' tool found':' tools found'):'Choose a tool or search by task';list.replaceChildren();for(const t of matches){const li=el('li'),a=el('a'),strong=el('strong',t.title),desc=el('span',t.description);a.href=t.href;a.append(strong,desc);li.append(a);list.append(li)}if(!matches.length)list.append(el('li','Try a shorter word such as “quote”, “budget”, or “repair”.'));}
 input.addEventListener('input',render);details.addEventListener('keydown',e=>{if(e.key==='Escape'){details.open=false;details.querySelector('summary').focus()}});render();
}
