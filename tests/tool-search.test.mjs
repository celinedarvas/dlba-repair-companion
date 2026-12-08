import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {findTools,tools} from '../public/tool-catalog.mjs';
import {mountToolSearch} from '../public/tool-search.mjs';
test('every tool has a real internal destination and common homeowner words find the right task',()=>{
 for(const tool of tools)assert.ok(tool.href.startsWith('/'));
 for(const [query,title] of [['plumbing','Find a contractor'],['warranty','My home records'],['buffer','My Budget'],['permit','My home records'],['sign in','DLBA owner login & privacy'],['quote compare','Review a quote']])assert.ok(findTools(query).some(t=>t.title===title),query);
 assert.equal(findTools('zzzz').length,0);
});
test('shared search updates links, explains an empty result, and closes with Escape',()=>{
 const {document,window}=parseHTML('<div id="host"></div>');globalThis.document=document;const host=document.getElementById('host');mountToolSearch(host);mountToolSearch(host);assert.equal(host.children.length,1);
 const input=host.querySelector('input');input.value='warranty';input.dispatchEvent(new window.Event('input'));assert.equal(host.querySelectorAll('li').length,1);assert.equal(host.querySelector('a').getAttribute('href'),'/legacy/#manual');
 input.value='zzzz';input.dispatchEvent(new window.Event('input'));assert.match(host.querySelector('li').textContent,/Try a shorter word/);
 const details=host.querySelector('details');details.open=true;const event=new window.Event('keydown',{bubbles:true});Object.defineProperty(event,'key',{value:'Escape'});input.dispatchEvent(event);assert.equal(details.open,false);delete globalThis.document;
});
