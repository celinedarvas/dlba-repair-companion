'use client';
import {useEffect,useState} from 'react';
export default function ThemeToggle(){
 const [dark,setDark]=useState(false);
 useEffect(()=>{const sync=()=>setDark(document.documentElement.dataset.theme==='dark');sync();window.addEventListener('hub-theme-change',sync);return()=>window.removeEventListener('hub-theme-change',sync)},[]);
 function toggle(){const next=!dark;document.documentElement.dataset.theme=next?'dark':'light';try{localStorage.setItem('dlba-hub-theme',next?'dark':'light')}catch{}setDark(next);window.dispatchEvent(new Event('hub-theme-change'))}
 return <button type="button" className="hub-theme-toggle" onClick={toggle} aria-pressed={dark} aria-label={dark?'Switch to light mode':'Switch to dark mode'}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{dark?<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>:<path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z"/>}</svg><span>{dark?'Light mode':'Dark mode'}</span></button>
}
