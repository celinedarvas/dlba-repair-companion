'use client';
import {contractorTabs} from '../public/contractor-navigation.mjs';
export default function ContractorNav({started,repairId,onPrepare}:{started:boolean;repairId?:string;onPrepare:()=>void}){
 return <nav className="hub-nav owner-subnav" aria-label="Contractor Hub">{contractorTabs.map(item=>{
 const href=repairId&&(item.key==='quote'||item.key==='manual')?'/legacy/?repair='+encodeURIComponent(repairId)+'#'+item.key:item.href;
 return <a key={item.key} href={href} aria-current={item.key===(started?'prepare':'home')?'page':undefined} onClick={item.key==='prepare'?event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();onPrepare()}:undefined}>{item.label}</a>;
 })}</nav>;
}
