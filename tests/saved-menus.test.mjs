import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {mountSavedNavigation} from '../public/legacy/saved-navigation.mjs';
import {savedMenuShell} from '../public/saved-menu-shell.mjs';
import {mapIcon} from '../public/map-icons.mjs';
test('simplified saved menus retain access to notes, quote versions, and home records',async()=>{
 const {document,window}=parseHTML('<html><body><nav id="saved">'+savedMenuShell()+'</nav></body></html>');
 const previous={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,localStorage:globalThis.localStorage};
 Object.assign(globalThis,{document,window,localStorage:{getItem:()=>null},fetch:async url=>({ok:true,json:async()=>url.includes('home-manual')?{enabled:true,records:[{id:'permit-1',title:'Roof permit',source:'Permit'}]}:{repairs:[{id:'roof-1',name:'Roof repair',trade:'General',notes:'Leak near chimney',versions:[{text:'Written quote',title:'Roof quote'}]}]}})});
 let dispose;
 try{
  dispose=mountSavedNavigation(document.getElementById('saved'),{stage:'quote',legacy:true});
  await new Promise(resolve=>setImmediate(resolve));
  const root=document.getElementById('saved');
  assert.equal(root.querySelectorAll('details.saved-stage-menu').length,3);
  assert.equal(root.querySelectorAll('.stage-main').length,0);
  assert.equal(root.querySelector('#saved-prepare a').getAttribute('href'),'/contractor-hub/?repair=roof-1#prepare');
  assert.match(root.querySelector('#saved-quote a').getAttribute('href'),/repair=roof-1&version=1#quote/);
  assert.equal(root.querySelector('#saved-manual a').getAttribute('href'),'/legacy/?record=permit-1#manual');
  assert.deepEqual([...root.querySelectorAll('.saved-count')].map(n=>n.textContent),['1','1','1']);
 }finally{dispose?.();Object.assign(globalThis,previous);}
});
test('saved-work shell exists in both static pages before scripts run',async()=>{
 for(const page of ['legacy','contractors']){
  const {document}=parseHTML(await readFile(new URL('../public/'+page+'/index.html',import.meta.url),'utf8'));
  assert.equal(document.querySelectorAll('.companion-steps .saved-stage-menu').length,3);
  assert.equal(document.querySelectorAll('.companion-steps .stage-main').length,0);
 }
});
test('map markers use consistent SVG symbols with accessible surrounding text',()=>{
 for(const kind of ['property','business','home']){const {document}=parseHTML(mapIcon(kind));assert.equal(document.querySelector('svg').getAttribute('aria-hidden'),'true');assert.equal(document.querySelector('svg').getAttribute('stroke-width'),'1.5');assert.ok(document.querySelector('path'));}
});
