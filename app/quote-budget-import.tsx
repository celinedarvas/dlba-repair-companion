'use client';
import {useEffect,useState} from 'react';
import {quoteTotal} from '../public/legacy/repair-store.mjs';
import {validQuoteRef,quoteRecordUrl,priceImpact} from '../public/quote-budget.mjs';
import {readQuoteTransfer} from '../public/quote-transfer.mjs';
type Ref={repairId:string;version:number};
type Row={id:string;repair:string;chosen:number|null};
type Quote={name?:string;title:string;text:string;ref?:Ref};
const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n);
export default function QuoteBudgetImport({signedIn,scope,rows,buffer,onApply}:{signedIn:boolean;scope:string;rows:Row[];buffer:number;onApply:(id:string,amount:number,ref?:Ref)=>void}){
 const [requested,setRequested]=useState(false),[quote,setQuote]=useState<Quote|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[requiresSignIn,setRequiresSignIn]=useState(false),[rowId,setRowId]=useState(''),[amount,setAmount]=useState(''),[applied,setApplied]=useState(false);
 useEffect(()=>{
  const query=new URLSearchParams(location.search);if(!query.has('quoteRepair')&&!query.has('quoteDraft')){setLoading(false);return;}
  setRequested(true);setError('');setRequiresSignIn(false);
  const open=(q:Quote)=>{setQuote(q);const total=quoteTotal(q.text);setAmount(total===null?'':String(total));};
  if(query.has('quoteDraft')){const draft=readQuoteTransfer(query.get('quoteDraft'),scope,sessionStorage);if(draft)open(draft);else setError('This quote transfer is no longer available. Go back to the quote review and select Use this price in My Budget again.');setLoading(false);return;}
  const ref={repairId:query.get('quoteRepair')||'',version:Number(query.get('quoteVersion'))};
  if(!validQuoteRef(ref)){setError('This quote link is incomplete. Open Saved quotes and choose a quote again.');setLoading(false);return;}
  if(!signedIn){setRequiresSignIn(true);setLoading(false);return;}
  let active=true;setLoading(true);
  fetch('/api/repair-records',{cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>{const d=await r.json() as {error?:string;repairs?:{id:string;name:string;versions:{title?:string;text:string}[]}[]};if(!r.ok)throw Error(d.error||'Could not open this quote.');const repair=d.repairs?.find(r=>r.id===ref.repairId),version=repair?.versions?.[ref.version-1];if(!version)throw Error('This quote is not available in your account. Open Saved quotes to choose another.');if(active)open({name:repair.name,title:version.title||'Saved quote',text:version.text,ref});}).catch(e=>{if(active)setError(e.message||'Could not open this quote. Try again from Saved quotes.')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false};
 },[signedIn,scope]);
 useEffect(()=>{if(applied&&rows.find(r=>r.id===rowId)?.chosen!==Number(amount))setApplied(false)},[rows,rowId,amount,applied]);
 if(!requested)return null;
 const selected=rows.find(r=>r.id===rowId),value=amount.trim()===''?null:Number(amount),valid=value!==null&&Number.isFinite(value)&&value>=0&&value<=100000000;
 return <section className="hub-quote-import" id="quote-price" aria-labelledby="quote-price-title"><h3 id="quote-price-title">Use a quote price in My Budget</h3>{loading?<p role="status">Opening your quote…</p>:error?<p role="alert">{error} <a href="/legacy/#quote">Back to quote review</a></p>:requiresSignIn?<p><a href={'/signin-with-chatgpt?return_to='+encodeURIComponent('/my-budget/'+(typeof location!=='undefined'?location.search:''))}>Sign in to open your saved quote</a>.</p>:quote&&<>
 <p><strong>{quote.title}</strong>{quote.ref?<> · Saved under {quote.name}. <a href={quoteRecordUrl(quote.ref)||'/legacy/#quote'}>Open original quote</a></>:<> · Your quote stays unsaved. Only the price is added to your budget.</>}</p>
 <p>Choose the repair this price covers. For a quote covering several repairs, enter only this repair’s amount.</p>
 <details><summary>Read quote text</summary><pre>{quote.text}</pre></details>
 {!applied?<><div className="hub-import-fields"><label>Budget repair<select value={rowId} onChange={e=>setRowId(e.target.value)}><option value="">Choose a repair</option>{rows.map(r=><option value={r.id} key={r.id}>{r.repair}</option>)}</select></label><label>Price for this repair ($)<input type="number" min="0" max="100000000" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label></div>
 <p className="hub-search-hint">{quoteTotal(quote.text)===null?'No clear total was found. Enter the amount from your quote.':'Check that the suggested amount covers this repair.'} If the repair is missing, use Add a repair below.</p>
 {selected&&valid&&<p className="hub-impact" role="status">{selected.repair}: {selected.chosen===null?'No price yet':money(selected.chosen)} → {money(value!)}. With your {buffer}% buffer, money remaining {priceImpact(selected.chosen,value!,buffer)>=0?'decreases':'increases'} by {money(Math.abs(priceImpact(selected.chosen,value!,buffer)))}.</p>}
 <button className="owner-button" disabled={!selected||!valid} onClick={()=>{if(selected&&valid){onApply(selected.id,value!,quote.ref);setApplied(true)}}}>Apply price to my budget</button> <a href="/my-budget/">Cancel</a></>:<p role="status">Price added to your budget draft. You can undo below.{signedIn?' Select Save my plan to keep it in your account.':' Sign in to save your plan.'}</p>}
 </>}</section>;
}
