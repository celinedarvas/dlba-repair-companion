'use client';

import {useEffect, useState} from 'react';

type Draft = {id:string; url:string};
type Saved = {id:string;category:string};

function endpoint(repair:string,photo?:string) {
  return '/api/repair-photos?' + new URLSearchParams({repair,...(photo ? {photo} : {})});
}

async function request<T = {photos:Saved[]}>(repair:string,photo?:string,options?:RequestInit) {
  const response = await fetch(endpoint(repair,photo),{signal:AbortSignal.timeout(30000),...options});
  const data = await response.json() as T & {error?:string};
  if (!response.ok) throw Object.assign(new Error(data.error || 'Photo storage is unavailable.'),{status:response.status});
  return data;
}

export function useRepairPhotoAttachments(photo:string,trade:string,repairId:string,savedIds?:string[]) {
  const category = trade === 'Plumbing' ? 'plumbing' : trade === 'Heating and cooling' ? 'heating-cooling' : 'electrical';
  const [drafts,setDrafts] = useState<Draft[]>([]);
  const [saved,setSaved] = useState<Saved[]>([]);
  const [notice,setNotice] = useState('');
  const [ready,setReady] = useState(false);

  useEffect(() => {
    setNotice('');
    setDrafts(photo ? [{id:category+'_'+crypto.randomUUID()+'.jpg',url:photo}] : []);
  },[photo,category]);

  useEffect(() => {
    let active = true;
    if(savedIds){setSaved(savedIds.map(id=>({id,category:id.split('_')[0]})));setReady(true);return;}
    if (!repairId) {setSaved([]);setReady(true);return;}
    setReady(false);
    request(repairId).then(data => {if (active){setSaved(data.photos);setReady(true);}}).catch(() => {if(active)setNotice('Saved photos could not load. Reopen this repair to retry before saving.');});
    return () => {active = false;};
  },[repairId,JSON.stringify(savedIds)]);

  function remove(draft:Draft) {
    setDrafts(current => current.filter(item => item.id !== draft.id));
  }

  async function upload(repair:string) {
    if(!ready)throw Error('Wait for saved photos to load before saving. If they could not load, reopen this repair and retry.');
    const photoIds=saved.map(item=>item.id);
    for (const draft of drafts) {
      const body = await (await fetch(draft.url)).blob();
      const item = await request<Saved>(repair,draft.id,{method:'POST',headers:{'Content-Type':body.type},body});
      photoIds.push(item.id);
      remove(draft);
      setSaved(current => [...current.filter(entry=>entry.id!==item.id),item]);
    }
    return photoIds;
  }

  function removeSaved(item:Saved) {
    setSaved(current => current.filter(entry=>entry.id!==item.id));
    setNotice('Photo removed from this draft. Save the repair to keep this change.');
  }

  const preview = (disabled:boolean) => <section className="record-photos" aria-labelledby="record-photos-heading">
    <div className="record-section-heading"><h3 id="record-photos-heading">{drafts.length+saved.length === 1 ? 'Repair photo' : 'Repair photos'}</h3></div>
    {(drafts.length>0||saved.length>0) && <ul className="repair-photo-grid" aria-label="Photos attached to this repair">
      {saved.map((item,index)=><li key={item.id}>
        <a href={endpoint(repairId,item.id)} target="_blank" rel="noopener noreferrer"><img loading="lazy" src={endpoint(repairId,item.id)} alt={'Repair photo '+(index+1)}/></a>
        <div className="photo-caption"><span>Photo {index+1}</span><button type="button" className="text-button" disabled={disabled} onClick={()=>void removeSaved(item)} aria-label={'Remove photo '+(index+1)}>Remove</button></div>
      </li>)}
      {drafts.map((draft,index)=><li key={draft.id}>
        <img src={draft.url} alt={'Repair photo '+(saved.length+index+1)}/>
        <div className="photo-caption"><span>Photo {saved.length+index+1}</span><button type="button" className="text-button" disabled={disabled} onClick={()=>remove(draft)} aria-label={'Remove photo '+(saved.length+index+1)}>Remove</button></div>
      </li>)}
    </ul>}
    {notice&&<p role="status" className="notice">{notice}</p>}
  </section>;
  return {count:drafts.length,savedCount:saved.length,ready,upload,preview};
}
