'use client';

import {useEffect, useRef, useState} from 'react';

type Resource = {name:string; category:string; description:string; url:string};

function resourceSource(url:string) {
  const host = new URL(url).hostname.replace(/^www\./,'');
  if (host === 'buildingdetroit.org') return 'Official Detroit Land Bank Authority website';
  if (host === 'detroitmi.gov') return 'Official City of Detroit website';
  if (host === 'habitatdetroit.org') return 'Habitat for Humanity Detroit';
  return host;
}

export default function RepairResources() {
  const [resources,setResources] = useState<Resource[] | null>(null);
  const [status,setStatus] = useState('');
  const [failed,setFailed] = useState(false);
  const loading = useRef(false);

  async function load() {
    if (loading.current) return;
    loading.current = true;
    setFailed(false);
    setStatus('Loading repair resources…');
    try {
      const response = await fetch('/api/repair-resources');
      if (!response.ok) throw new Error('Unavailable');
      const data = await response.json() as {resources:Resource[]};
      setResources(data.resources);
      setStatus(data.resources.length ? '' : 'No resources are listed right now.');
    } catch {
      setStatus('Couldn’t load repair resources.');
      setFailed(true);
    } finally {
      loading.current = false;
    }
  }

  useEffect(() => {void load();},[]);

  return <section className="repair-resources" aria-labelledby="repair-resources-heading">
    <h3 id="repair-resources-heading">Repair resources</h3>
    <p>Use the source links for current guidance. Contractor Hub is a student prototype and is not an official DLBA website.</p>
    {status && <p role="status">{status}</p>}
    {failed && <button type="button" className="button secondary" onClick={load}>Try again</button>}
    {!!resources?.length && <ul>{resources.map(resource => <li key={resource.url}>
      {resource.category && <div className="resource-category">{resource.category}</div>}
      <a href={resource.url} target="_blank" rel="noopener noreferrer">{resource.name}</a>
      <div className="resource-source">Source: {resourceSource(resource.url)}</div>
      {resource.description && <p>{resource.description}</p>}
    </li>)}</ul>}
  </section>;
}
