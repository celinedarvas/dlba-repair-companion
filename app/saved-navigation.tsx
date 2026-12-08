'use client';
import {useEffect,useRef} from 'react';
import {savedMenuSpecs} from '../public/saved-menu-shell.mjs';
import {mountSavedNavigation} from '../public/legacy/saved-navigation.mjs';

export default function SavedNavigation({savedOnly,repairId}:{savedOnly?:boolean;repairId?:string}) {
 const root=useRef<HTMLElement>(null);
 useEffect(()=>mountSavedNavigation(root.current,{stage:'prepare',savedOnly}),[savedOnly]);
 useEffect(()=>{
  for(const stage of ['quote','manual']){
   const link=root.current?.querySelector<HTMLAnchorElement>('a[data-stage='+stage+']');
   if(link)link.href='/legacy/'+(repairId?'?repair='+encodeURIComponent(repairId):'')+'#'+stage;
  }
 },[repairId,savedOnly]);
 return <nav className={'companion-steps'+(savedOnly?'':' saved-stage-nav saved-shortcuts')} aria-label="Saved work" ref={root}>{!savedOnly&&savedMenuSpecs.map(([stage,label])=><details key={stage} className="saved-stage-menu" name="saved-stage-menus" id={'saved-'+stage}><summary aria-label={label}><span>{label}</span><span className="saved-count">…</span></summary><div className="saved-stage-list"><p className="saved-empty">Loading saved items…</p></div></details>)}</nav>;
}
