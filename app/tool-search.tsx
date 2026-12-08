'use client';
import {useEffect,useRef} from 'react';
import {mountToolSearch} from '../public/tool-search.mjs';
export default function ToolSearch(){const ref=useRef<HTMLDivElement>(null);useEffect(()=>{mountToolSearch(ref.current)},[]);return <div className="hub-search-host" ref={ref}/>;}
