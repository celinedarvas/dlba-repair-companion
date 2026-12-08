import {prepareQuoteTransfer} from '../quote-transfer.mjs';
import {quoteBudgetUrl} from '../quote-budget.mjs';
const el=(tag,text,className)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e};
export function quoteBudgetActions(quotes,{saved,prepare=prepareQuoteTransfer,navigate=url=>location.assign(url)}={}){
 const panel=el('section',null,'quote-budget-actions'),buttons=[];
 const status=el('p');status.setAttribute('role','status');status.hidden=true;
 for(const [i,quote]of quotes.entries()){
  const button=el('button',quotes.length===1?'Use this price in My Budget':'Use quote '+(i+1)+' in My Budget');button.type='button';
  const item=el('div',null,'quote-budget-choice');if(quotes.length>1)item.append(el('strong',quote.label));item.append(button);panel.append(item);buttons.push(button);
  button.onclick=async()=>{status.hidden=true;button.disabled=true;button.textContent='Opening My Budget…';try{const savedUrl=saved&&quoteBudgetUrl(saved.repairId,saved.numbers[i]);const url=savedUrl||await prepare({title:quote.label.slice(0,250),text:quote.text});navigate(url)}catch(error){status.textContent=error.message||'Could not open My Budget. Try again.';status.hidden=false;button.disabled=false;button.textContent=quotes.length===1?'Use this price in My Budget':'Use quote '+(i+1)+' in My Budget';}};
 }
 panel.append(status);
 return {element:panel,setTitles(titles){panel.querySelectorAll('.quote-budget-choice strong').forEach((e,i)=>{e.textContent=titles[i]||quotes[i].label});quotes.forEach((q,i)=>{if(titles[i])q.label=titles[i]});}};
}
export function compactQuoteSave(quotes,{titles=[],linkedRepair='',save,onOpenSaved}={}){
 const panel=el('section',null,'quote-save-panel quote-save-compact');
 const heading=el('h3',quotes.length===1?'Want to save this quote?':'Want to save these quotes?');
 const button=el('button',quotes.length===1?'Save quote':'Save quotes','secondary');button.type='button';
 const status=el('p');status.setAttribute('role','status');status.hidden=true;
 const done=new Set();let repairId=linkedRepair;
 button.onclick=async()=>{button.disabled=true;button.textContent='Saving…';status.hidden=true;try{
  for(const [i,quote]of quotes.entries()){if(done.has(i))continue;const repair=await save(quote.text,(titles[i]||quote.label).slice(0,100),repairId,(quotes.length===1?(titles[0]||quote.label):'Quote comparison').slice(0,100));repairId=repair.id;done.add(i);}
  heading.textContent=quotes.length===1?'Quote saved.':'Quotes saved.';button.textContent='Saved quotes';button.disabled=false;button.onclick=()=>onOpenSaved?.();
 }catch(error){status.textContent=(done.size?'Some quotes were saved. ':'')+(error.message||'Could not save. Try again.');status.hidden=false;button.disabled=false;button.textContent=done.size?'Finish saving':'Try saving again';}};
 panel.append(heading,button,status);return panel;
}
