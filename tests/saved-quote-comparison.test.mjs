import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {setupRepairHistory} from '../public/legacy/repair-history.mjs';

test('saved quotes can be selected together again using contractor names',async()=>{
 const {document,window}=parseHTML('<html><body><details class="saved-stage-menu"><details id="repairHistory"><select id="historyRepair"><option value="">Choose</option></select><select id="recordRepair"><option value="">Choose</option></select><div id="historyDetails"></div><p id="historyStatus"></p><button id="downloadRepairHistory"></button></details></details></body></html>');
 const versions=[{title:'Hadley',text:'Hadley quote',added:'2026-11-17'},{title:'Dag',text:'Dag quote',added:'2026-11-17'}];
 const repair={id:'saved-repair',name:'Roof repair',versions};
 globalThis.document=document;globalThis.window=window;
 globalThis.location={search:'?repair=saved-repair&version=1'};
 globalThis.localStorage={getItem:()=>JSON.stringify([repair])};
 // linkedom does not implement the browser's select value setter.
 for(const select of document.querySelectorAll('select'))Object.defineProperty(select,'value',{writable:true,value:''});
 const section=document.getElementById('repairHistory');section.scrollIntoView=()=>{};
 let chooserOpened=false;window.addEventListener('choose-saved-quotes',()=>chooserOpened=true);
 const opened=[];const history=setupRepairHistory((quotes,numbers,name)=>opened.push({quotes,numbers,name}));
 await Promise.resolve();assert.equal(opened.length,0);assert.equal(chooserOpened,true);
 history.chooseComparison();
 assert.equal(chooserOpened,true);assert.equal(section.parentElement.open,false);
 const pickers=document.querySelectorAll('#historyDetails select');
 assert.equal(pickers.length,2);assert.deepEqual([...pickers[0].querySelectorAll('option')].map(item=>item.textContent),['Hadley','Dag']);
 const buttons=document.querySelectorAll('#historyDetails button');buttons[0].onclick();assert.equal(opened[0].quotes.length,1);buttons[1].onclick();
 assert.deepEqual(opened[1],{quotes:versions,numbers:[1,2],name:'Roof repair'});
 pickers[1].selectedIndex=0;buttons[1].onclick();
 assert.match(document.getElementById('historyStatus').textContent,/different/);
 assert.equal(opened.length,2);
});
