import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
const stylesheet=readFileSync(new URL('../public/hub-polish.css',import.meta.url),'utf8');
const root=postcss.parse(stylesheet);
function vars(selector){let values={};root.walkRules(rule=>{if(rule.selector===selector)rule.walkDecls(d=>{values[d.prop]=d.value})});return values;}
function rgb(hex){if(hex.length===4)hex='#'+hex.slice(1).split('').map(c=>c+c).join('');return hex.replace('#','').match(/.{2}/g).map(v=>parseInt(v,16)/255)}
function luminance(hex){return rgb(hex).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0)}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
test('shared light and dark palettes provide readable text on every standard contractor surface',()=>{
 for(const selector of [':root',':root[data-theme=dark]']){const colors=vars(selector);for(const surface of ['--hub-page','--hub-paper','--hub-wash'])for(const text of ['--hub-ink','--hub-muted','--hub-link'])assert.ok(contrast(colors[text],colors[surface])>=4.5,`${selector}: ${text} on ${surface}`);
 for(const [text,fill] of [['--hub-button-text','--hub-button'],['--hub-success','--hub-success-fill'],['--hub-danger','--hub-danger-fill'],['--hub-gold','--hub-gold-fill']])assert.ok(contrast(colors[text],colors[fill])>=4.5,`${selector}: ${text} on ${fill}`);}
});
test('Contractor Hub CSS cannot introduce unthemed light card surfaces',()=>{
 for(const file of ['public/legacy/style.css','public/contractors/directory.css','app/globals.css']){
 const css=postcss.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'));
 css.walkDecls(d=>{if((file==='public/legacy/style.css'&&!/quote|#manual|home-calendar|rehabCost/.test(d.parent.selector||''))||!/^background(?:-color)?$/.test(d.prop))return;
 const raw=d.value.replace(/var\([^)]*\)/g,'');const matches=raw.match(/#[a-f0-9]{3,6}\b|\bwhite\b/gi)||[];
 for(let color of matches){if(color==='white')color='#ffffff';if(color.length===4)color='#'+color.slice(1).split('').map(c=>c+c).join('');assert.ok(luminance(color)<.7,`${d.parent.selector} uses a light surface without a shared theme token: ${d.value}`);}
 });}
});
