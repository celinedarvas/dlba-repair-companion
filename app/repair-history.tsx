'use client';

import {useEffect, useRef, useState} from 'react';
import {readRepairs, saveRepair} from '../public/legacy/repair-store.mjs';

export default function RepairHistory({trade, notes, message, onLoad}: {
  trade: string; notes: string; message: string; onLoad: (notes: string, trade: string, message: string) => void;
}) {
  const [name,setName] = useState('');
  const [id,setId] = useState('');
  const [status,setStatus] = useState('');
  const [repairs,setRepairs] = useState<{id:string;name:string;notes:string;trade:string;message:string}[]>([]);
  const loadInitial = useRef(onLoad);
  useEffect(() => {
    const saved = readRepairs();
    setRepairs(saved);
    const selected = saved.find(repair => repair.id === new URLSearchParams(location.search).get('repair'));
    if (!selected) return;
    setId(selected.id);
    setName(selected.name);
    loadInitial.current(selected.notes, selected.trade, selected.message);
  }, []);
  return <details className="repair-save" open={id ? true : undefined}>
    <summary>Save or open a repair</summary>
    <label htmlFor="saved-repair">Saved repairs</label>
    <select id="saved-repair" value={id} onChange={event => {
      const item = repairs.find(repair => repair.id === event.target.value);
      setId(item?.id ?? '');
      setName(item?.name ?? '');
      setStatus('');
      if (item) onLoad(item.notes, item.trade, item.message);
    }}>
      <option value="">Start a new repair</option>
      {repairs.map(repair => <option value={repair.id} key={repair.id}>{repair.name}</option>)}
    </select>
    <form onSubmit={event => {
      event.preventDefault();
      try {
        const item = saveRepair({id,name,trade,notes,message});
        setId(item.id);
        setRepairs(readRepairs());
        setStatus('Saved in this browser.');
      } catch (error) {
        setStatus(error instanceof Error ? error.message : 'Couldn’t save this repair.');
      }
    }}>
      <label htmlFor="repair-name">Repair name</label>
      <input id="repair-name" value={name} placeholder="Kitchen sink pipe" required maxLength={100} onChange={event=>setName(event.target.value)} />
      <div className="actions">
        <button type="submit">Save call notes</button>
        {id && <a className="button secondary" href={`/legacy/index.html?repair=${encodeURIComponent(id)}#quote`}>Open repair history</a>}
      </div>
      <p role="status">{status}</p>
    </form>
  </details>;
}
