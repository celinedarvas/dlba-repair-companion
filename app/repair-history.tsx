'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {useRepairPhotoAttachments} from './repair-photos';
import {saveRepairBundle} from '../public/legacy/repair-store.mjs';
export type Repair = {id:string;name:string;notes:string;trade:string;message:string;photoIds?:string[];versions?:{text:string;title:string;added:string}[];storage?:string};
export default function RepairHistory({trade,notes,message,photo,record,onSaved,onNewPhoto,children,demo=false}:{
 trade:string;notes:string;message:string;photo:string;record:Repair|null;onSaved:(repair:Repair)=>void;onNewPhoto:()=>void;children:ReactNode;demo?:boolean;
}){
 const [name,setName]=useState(record?.name??'');
 const [status,setStatus]=useState('');const [saving,setSaving]=useState(false);const [saved,setSaved]=useState(false);const [signIn,setSignIn]=useState(false);
 const pendingId=useRef(record?.id??crypto.randomUUID());
 const attachments=useRepairPhotoAttachments(photo,trade,record?.id??pendingId.current,record?record.photoIds:[]);
 useEffect(()=>{if(!record||record.id===pendingId.current)return;setName(record?.name??'');pendingId.current=record?.id??crypto.randomUUID();setSaved(false);setStatus('');},[record?.id]);
 useEffect(()=>{if(!saving){setSaved(false);setStatus('');}},[name,notes,message,attachments.count,attachments.savedCount]);
 return <section className="repair-record-editor" aria-labelledby="repair-record-heading">
  <div className="record-heading"><div><p className="record-category">{trade} repair</p><h2 id="repair-record-heading">Your private repair notes and photos</h2></div>{saved&&<span className="saved-badge">Saved to your account</span>}</div>
  <p className="record-intro">Keep the repair name, your description, the repair notes, and every photo together in one place.</p>
  <form onSubmit={async event=>{
   event.preventDefault();if(saving||demo)return;setSaving(true);setSignIn(false);setStatus('');
   pendingId.current ||= record?.id??crypto.randomUUID();
   try{
    const item=await saveRepairBundle({id:pendingId.current,name,trade,notes,message},attachments.upload) as Repair;
    onSaved(item);setSaved(true);setStatus('Saved together to your account. Find this repair in Saved repair notes above.');
   }catch(error){const failure=error as Error&{status?:number};setSignIn(failure.status===401);setSaved(false);setStatus(failure.message||'The repair could not be saved. Your draft is still here; try again.');}
   finally{setSaving(false);}
  }}>
   <fieldset disabled={saving} className="record-fields">
    <div className="record-name-field"><label htmlFor="repair-name">Name this repair <span>(required)</span></label><p id="repair-name-help">Name the specific issue, such as “Broken living room outlet,” so you can find it in Saved work.</p><input id="repair-name" aria-describedby="repair-name-help" value={name} onChange={event=>{setName(event.target.value);setStatus('');}} required maxLength={100} placeholder="For example, broken living room outlet"/></div>
    {children}
    <details className="original-notes"><summary>Your original description</summary><p>{notes}</p></details>
    {(attachments.count>0||attachments.savedCount>0||!attachments.ready)&&attachments.preview(saving)}
   </fieldset>
   <div className="record-save-footer"><div><p className="small">Private to your signed-in account. Available when you return on another device.</p>{status&&<p className={saved?'save-success':'error'} role="status">{status}{saved&&<> <button type="button" className="text-button" onClick={()=>window.dispatchEvent(new Event('show-saved-messages'))}>View saved messages ↑</button></>}</p>}</div><button className="save-record-button" type="submit" disabled={saving||saved||!attachments.ready}>{saving?'Saving repair…':saved?'✓ Repair saved':record?.storage==='account'?'Save changes':'Save repair'}</button></div>
   {saved&&<div className="notice"><strong>Review another photo</strong><p>AI reviews one photo at a time. Start a new repair and give it its own name when you save it.</p><button type="button" className="button secondary" onClick={onNewPhoto}>Start a new photo review</button></div>}
   {signIn&&<a href="/signin-with-chatgpt?return_to=%2Fcontractor-hub%2F%23prepare" target="_blank" rel="noopener noreferrer">Sign in in a new tab, then retry here</a>}
  </form>
 </section>;
}
