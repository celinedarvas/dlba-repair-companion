'use client';
import {useEffect,useRef} from 'react';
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
 return <nav className="companion-steps" aria-label={savedOnly ? "Saved work" : "Repair tools and saved work"} ref={root}/>;
}
