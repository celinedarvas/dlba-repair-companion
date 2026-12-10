'use client';
import {useEffect,useRef,useState} from 'react';
import {tradeForRepair} from '../lib/repair-journey.mjs';
import {requestJson} from '../public/resilient-request.mjs';
type Cost={id:string;repair_id:string;repair_name:string;amount:number;completed_on:string;share_with_research:boolean};
type Repair={id:string;repair:string};
const money=(amount:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2}).format(amount);
export default function ActualRepairCosts({signedIn,selectedRepair,onClose}:{signedIn:boolean;selectedRepair:Repair|null;onClose:()=>void}){
 const [records,setRecords]=useState<Cost[]>([]),[amount,setAmount]=useState(''),[day,setDay]=useState(''),[share,setShare]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState(''),[error,setError]=useState(''),[status,setStatus]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),pendingId=useRef(''),pending=useRef(false);
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Detroit',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 async function load(){setLoading(true);setLoadError('');try{const data=await requestJson('/api/repair-costs');if(!Array.isArray(data.records))throw Error();setRecords(data.records);}catch{setLoadError('Your paid repair records couldn’t load. Try again.');}finally{setLoading(false);}}
 useEffect(()=>{if(signedIn)void load();else setRecords([]);},[signedIn]);
 useEffect(()=>{if(selectedRepair){pendingId.current=crypto.randomUUID();setAmount('');setDay('');setShare(false);setError('');dialog.current?.showModal();}else dialog.current?.close();},[selectedRepair?.id]);
 function close(){if(!pending.current)onClose();}
 async function save(event:React.FormEvent){event.preventDefault();if(pending.current||!selectedRepair||!signedIn)return;pending.current=true;setBusy(true);setError('');setStatus('');try{const data=await requestJson('/api/repair-costs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:pendingId.current,repairId:selectedRepair.id,repairName:selectedRepair.repair,category:tradeForRepair(selectedRepair.repair),amount:Number(amount),completedOn:day,shareWithResearch:share})});if(!data.record?.id)throw Error();setRecords(current=>[data.record,...current.filter(record=>record.id!==data.record.id)]);setStatus(`Amount paid for ${selectedRepair.repair} saved${share?' with research sharing enabled':' privately'}.`);onClose();}catch{setError('Couldn’t save this cost. Your entries are still here. Try saving again.');}finally{pending.current=false;setBusy(false);}}
 async function sharing(record:Cost){if(pending.current)return;pending.current=true;setBusy(true);setLoadError('');try{const data=await requestJson('/api/repair-costs',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:record.id,shareWithResearch:!record.share_with_research})});if(!data.record?.id)throw Error();setRecords(current=>current.map(r=>r.id===record.id?data.record:r));setStatus(record.share_with_research?'Sharing stopped. This cost is now private.':'Research sharing enabled for this cost.');}catch{setLoadError('Couldn’t change sharing. Your previous setting is unchanged. Try again.');}finally{pending.current=false;setBusy(false);}}
 return <>
 {status&&<p role="status" className="owner-small">{status}</p>}
 {signedIn&&(records.length>0||loading||loadError)&&<details className="paid-repair-records"><summary>Paid repair records{records.length?` (${records.length})`:''}</summary>{loading&&<p role="status">Loading paid repair records…</p>}{loadError&&<div role="alert"><p>{loadError}</p><button type="button" className="owner-text-button" onClick={load} disabled={busy||loading}>Reload records</button></div>}{records.length>0&&<ul className="actual-cost-list">{records.map(record=><li key={record.id}><div><strong>{record.repair_name}</strong><span>{money(Number(record.amount))} · {record.completed_on}</span><small>{record.share_with_research?'Research sharing enabled':'Private'}</small></div><button className="owner-text-button" type="button" disabled={busy} onClick={()=>sharing(record)}>{record.share_with_research?'Stop sharing':'Share in summaries'}</button></li>)}</ul>}</details>}
 <dialog ref={dialog} className="actual-cost-dialog" aria-labelledby="actual-cost-heading" aria-describedby="actual-cost-repair" onCancel={event=>{event.preventDefault();close();}} onClose={close}>
 <div className="actual-cost-dialog-heading"><h3 id="actual-cost-heading">Record amount paid</h3><button type="button" className="owner-text-button" onClick={close} disabled={busy} aria-label="Close amount paid form">Close</button></div>
 <p id="actual-cost-repair"><strong>{selectedRepair?.repair}</strong></p>
 <p className="owner-small">Record what you paid. Your budget price stays unchanged.</p>
 <form onSubmit={save}><div className="actual-cost-dialog-fields"><label>Amount paid ($)<input autoFocus required type="number" min="0.01" max="100000000" step="0.01" value={amount} onChange={event=>setAmount(event.target.value)}/></label><label>Completion date<input required type="date" min="1900-01-01" max={today} value={day} onChange={event=>setDay(event.target.value)}/></label></div>
 <label className="actual-cost-consent"><input type="checkbox" checked={share} onChange={event=>setShare(event.target.checked)} aria-describedby="cost-sharing-note"/>Share this paid cost in research summaries</label><p className="owner-small" id="cost-sharing-note">Optional. Summaries appear after at least five owners contribute. Names, addresses, notes, and quotes are excluded. You can stop sharing in Paid repair records.</p>
 {error&&<p role="alert">{error}</p>}
 {!signedIn&&<p className="owner-small">Sign in to save this paid cost to your account.</p>}
 <div className="owner-actions">{signedIn?<button className="owner-button" type="submit" disabled={busy}>{busy?'Saving…':'Save amount paid'}</button>:<a className="owner-button" href="/signin-with-chatgpt?return_to=%2Fmy-budget%2F">Sign in to save</a>}<button type="button" className="owner-text-button" onClick={close} disabled={busy}>Cancel</button></div></form>
 </dialog>
 </>;
}
