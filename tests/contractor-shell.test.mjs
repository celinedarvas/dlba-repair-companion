import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import vm from 'node:vm';
import {mountToolSearch} from '../public/tool-search.mjs';

test('directory and quote navigation exist before JavaScript executes',async()=>{
 for(const page of ['contractors','legacy']){
  const {document}=parseHTML(await readFile(new URL(`../public/${page}/index.html`,import.meta.url),'utf8'));
  assert.equal(document.querySelectorAll('.owner-primary-nav').length,1);
  assert.equal(document.querySelectorAll('.owner-subnav a').length,5);
  assert.equal(document.querySelectorAll('.hub-search-host summary').length,1);
  assert.equal(document.querySelectorAll('.owner-primary-nav .hub-theme-toggle').length,1);
 }
});
test('search attaches to the initial shell without replacing it or duplicating controls',async()=>{
 const {document}=parseHTML(await readFile(new URL('../public/contractors/index.html',import.meta.url),'utf8'));
 globalThis.document=document;
 try{
  const host=document.querySelector('.hub-search-host'),summary=host.querySelector('summary');
  mountToolSearch(host);mountToolSearch(host);
  assert.equal(host.querySelector('summary'),summary);
  assert.equal(host.querySelectorAll('.hub-tool-search').length,1);
  assert.equal(host.querySelectorAll('.hub-search-panel').length,1);
  assert.ok(host.querySelectorAll('.hub-search-panel a').length>0);
  const input=host.querySelector('input');input.value='warranty';input.dispatchEvent(new document.defaultView.Event('input'));
  assert.match(host.querySelector('[role=status]').textContent,/tool/);
 }finally{delete globalThis.document;}
});
test('initial theme control is wired instead of appending another button',async()=>{
 const {document}=parseHTML(await readFile(new URL('../public/contractors/index.html',import.meta.url),'utf8'));
 const button=document.querySelector('.hub-theme-toggle');
 const store=new Map([['dlba-hub-theme','dark']]);
 vm.runInNewContext(await readFile(new URL('../public/hub-theme.js',import.meta.url),'utf8'),{
  document,location:{pathname:'/contractors/'},window:{addEventListener(){}},
  localStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)},setTimeout:fn=>fn()
 });
 assert.equal(document.querySelectorAll('.hub-theme-toggle').length,1);
 assert.equal(button.getAttribute('aria-pressed'),'true');
 button.onclick();
 assert.equal(document.documentElement.dataset.theme,'light');
 assert.equal(store.get('dlba-hub-theme'),'light');
});
