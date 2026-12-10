'use client';
import ToolSearch from '../tool-search';
import ContractorNav from '../contractor-nav';
import ThemeToggle from '../theme-toggle';
import {useState,useRef,useEffect} from 'react';
import RepairHistory, {type Repair} from '../repair-history';
import SavedNavigation from '../saved-navigation';
import {loadRepairs,readRepairs} from '../../public/legacy/repair-store.mjs';
import RepairResources from '../repair-resources';
import {demoPhoto,demoDescription,demoPhotoReview} from '../../public/legacy/demo-example.mjs';
const trades=['Electrical','Plumbing','Heating and cooling'] as const;
type Trade=typeof trades[number];
const people:Record<Trade,string>={Electrical:'electrician',Plumbing:'plumber','Heating and cooling':'heating and cooling contractor'};
const shared=['Have you worked on older Detroit homes or DLBA houses before?','What photos or information should I send you before you come?','Is there a fee to come look at the house? If I hire you, does that fee go toward the job?','Can you give me a written quote that explains what you’ll fix?','Does the price include labor, materials, permits, and inspections?'];
const questions:Record<Trade,string[]>={Electrical:[...shared,'If you open the walls, will you fix and paint them afterward, or do I need someone else?'],Plumbing:[...shared,'Does the work cover the pipes inside the house, the sewer line outside, or both?','If you open walls or dig outside, who handles the repairs and cleanup?'],'Heating and cooling':[...shared,'Can the system be repaired, or does it need to be replaced? Can you explain why?','Will you check the ducts, vents, and connections, too?','Does the price include removing the old equipment and testing the new system?']};
const finalQuestions=['If you find another problem, will you tell me the extra cost before doing the work?','Does your work come with a warranty? What does it cover, and how long does it last?'];
export default function Page(){
 const [started,setStarted]=useState(false);
 const [demoPhotoActive,setDemoPhotoActive]=useState(false);
 const [selectedRepair,setSelectedRepair]=useState<Repair|null>(null);
 const entryHeading=useRef<HTMLHeadingElement>(null);
 const focusHeadingOnStart=useRef(false);
 const [trade,setTrade]=useState<Trade>('Electrical');const [view,setView]=useState<'questions'|'chat'|'summary'>('questions');
 const [notes,setNotes]=useState('');const [photo,setPhoto]=useState('');const [filename,setFilename]=useState('');const [result,setResult]=useState('');const [kind,setKind]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [status,setStatus]=useState('');const [configured,setConfigured]=useState<boolean|null>(null);const [storage,setStorage]=useState(true);const [reading,setReading]=useState(false);
 const restored=useRef<{trade:Trade;notes:string}|null>(null);
 const file=useRef<HTMLInputElement>(null);const request=useRef<AbortController|null>(null);const version=useRef(0);
 useEffect(()=>{
  if(new URLSearchParams(location.search).get('tour')!=='call')return;
  setTrade('Plumbing');
  const openSample=()=>{
   cancel();setSelectedRepair(null);setDemoPhotoActive(true);setStarted(true);restored.current={trade:'Plumbing',notes:demoDescription};setTrade('Plumbing');setPhoto(demoPhoto);setFilename('Sample kitchen sink photo');setNotes(demoDescription);setView('chat');
  };
  const reviewSample=()=>{cancel();setKind('Private photo review');setResult(demoPhotoReview);setView('summary');};
  document.addEventListener('hub-demo-photo',openSample);
  document.addEventListener('hub-demo-review-photo',reviewSample);
  document.body.dataset.tourReactReady='true';
  document.dispatchEvent(new Event('tour-react-ready'));
  return ()=>{document.removeEventListener('hub-demo-photo',openSample);document.removeEventListener('hub-demo-review-photo',reviewSample);delete document.body.dataset.tourReactReady;};
 },[]);
 useEffect(()=>{
  const openPrep=()=>setStarted(location.hash==='#prepare'||new URLSearchParams(location.search).has('repair'));
  const params=new URLSearchParams(location.search);const requestedTrade=params.get('trade');if(trades.includes(requestedTrade as Trade))setTrade(requestedTrade as Trade);const budgetRepair=params.get('budgetRepair');if(budgetRepair&&!params.has('repair'))setNotes('I would like a quote for '+budgetRepair+'. ');
  openPrep();
  window.addEventListener('hashchange',openPrep);
  return ()=>window.removeEventListener('hashchange',openPrep);
 },[]);
 useEffect(()=>{
  let active=true;
  const id=new URLSearchParams(location.search).get('repair');
  if(id)loadRepairs().catch(()=>readRepairs()).then((repairs:Repair[])=>{
   if(!active)return;const item=repairs.find(repair=>repair.id===id);if(!item)return;
   setSelectedRepair(item);setStarted(true);setTrade(trades.includes(item.trade as Trade)?item.trade as Trade:'Electrical');
   restored.current={trade:item.trade as Trade,notes:item.notes};setNotes(item.notes);setResult(item.message);setKind('Saved repair message');setView(item.message?'summary':'chat');
  });
  return ()=>{active=false;};
 },[]);
 useEffect(()=>{
  if(!started||!focusHeadingOnStart.current)return;
  focusHeadingOnStart.current=false;
  entryHeading.current?.focus({preventScroll:true});
 },[started]);
 useEffect(()=>{fetch('/api/photo-help/status').then(r=>r.json() as Promise<{configured:boolean}>).then(d=>setConfigured(d.configured)).catch(()=>setConfigured(false));},[]);
 useEffect(()=>{try{if(restored.current?.trade===trade){setNotes(restored.current.notes);restored.current=null;return}setNotes(localStorage.getItem('dlba-call-'+trade)||'')}catch{setStorage(false)}},[trade]);
 function cancel(){request.current?.abort();version.current++;setBusy(false);setReading(false);setError('');setStatus('')}
 function openPreparation(){cancel();setView('questions');focusHeadingOnStart.current=!started;setStarted(true);if(location.hash!=='#prepare')history.pushState(null,'','#prepare');if(started)entryHeading.current?.focus()}
 function changeTrade(t:Trade){cancel();setDemoPhotoActive(false);setSelectedRepair(null);setTrade(t);setPhoto('');setFilename('');setResult('');setView('questions')}
 function updateNotes(s:string){setNotes(s);setError('');try{localStorage.setItem('dlba-call-'+trade,s)}catch{setStorage(false)}}
 function startNewPhotoReview(){
  cancel();setSelectedRepair(null);updateNotes('');setPhoto('');setFilename('');setResult('');setKind('');setView('chat');
  const url=new URL(location.href);url.searchParams.delete('repair');url.hash='prepare';history.replaceState(history.state,'',url);
  file.current?.click();
 }
 async function upload(f?:File){if(!f)return;cancel();const current=version.current;setReading(true);try{if(f.size>10*1024*1024)throw Error('Choose an image smaller than 10 MB.');if(!['image/jpeg','image/png','image/webp','image/gif'].includes(f.type))throw Error('Please use a JPG, PNG, WEBP, or GIF image.');const bitmap=await createImageBitmap(f);if(current!==version.current){bitmap.close();return}const canvas=document.createElement('canvas');const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();setPhoto(canvas.toDataURL('image/jpeg',.85));setFilename(f.name);setResult('');setView('chat')}catch(e){if(current===version.current)setError(e instanceof Error?e.message:'This image could not be opened. Please try another.')}finally{if(current===version.current)setReading(false);if(file.current)file.current.value=''}}
 async function analyze(){if(!notes.trim()){setError('Tell us what the photo shows and what you noticed first.');return}cancel();const controller=new AbortController();request.current=controller;setBusy(true);try{const r=await fetch('/api/photo-help',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({trade,context:notes,image:photo}),signal:controller.signal});const d=await r.json() as {text:string,error?:string};if(!r.ok)throw Error(d.error||'We couldn’t review this image. Please try again.');setResult(d.text);setKind('Private photo review');setView('summary')}catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not connect. Try again.')}finally{if(request.current===controller)setBusy(false)}}
 function manual(){if(!notes.trim()){setError('Add a few details about the problem first.');return}cancel();setKind('Your notes · ready to share');setResult(`I’m contacting you about ${trade.toLowerCase()} work in my home.\n\n1. Here is what I noticed: ${notes.trim()}\n\n2. ${photo?'I have a photo I can send before the visit.':'Please let me know what photos or information you need before the visit.'}\n\n3. Could you inspect the problem and explain what work is needed, what is included, and the cost in a written quote?`);setView('summary')}
 async function copy(){try{await navigator.clipboard.writeText(result);setStatus('Copied to your clipboard.')}catch{setStatus('Copy is unavailable. Select the text above, or download your notes.')}}
 function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([result],{type:'text/plain'}));a.download=`${trade.toLowerCase().replaceAll(' ','-')}-call-notes.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);setStatus('Your message has been downloaded.')}
 return <div className={started ? "companion-shell contractor-shell" : "companion-shell contractor-shell hub-home"}><header className="quote-header"><a href="/" aria-label="Contractor Hub home"><img src="/dlba-logo.png" alt="Detroit Land Bank Authority" width={235} height={136}/></a><nav className="quote-site-links" aria-label="DLBA resources">{['About','Properties','Programs','Initiatives','Resources','News','Events','FAQ'].map(s=><a key={s} href="https://buildingdetroit.org/" target="_blank" rel="noreferrer">{s}</a>)}</nav></header><div className="hub-sticky-nav"><nav className="owner-primary-nav" aria-label="Property Owner Hub"><a className="hub-nav-brand" href="/" aria-label="Property Owner Hub home"><img src="/dlba-logo.png" alt="Detroit Land Bank Authority" width={72} height={42}/></a><a href="/">Overview</a><a href="/my-house/">My House</a><a href="/my-budget/">My Budget</a><a href="/contractor-hub/" aria-current="page">Contractor Hub</a><a href="/resource-hub/">Resource Hub</a><a className="owner-login-link" href="/privacy/#owner-login">DLBA owner login</a><ThemeToggle/></nav><ContractorNav started={started} repairId={selectedRepair?.id} onPrepare={openPreparation}/></div><ToolSearch/><section className="quote-hero"><h1 ref={entryHeading} tabIndex={-1}>{!started?'Contractor Hub':view==='questions'?'Prepare for a call':view==='summary'?'Your repair notes':'Describe the problem'}</h1><p>{!started?'Find contractors, prepare for calls, review quotes, and keep your home records.':view==='questions'?'Know what to ask and explain the repair before you call.':view==='summary'?'Review your message and keep it with your repair record.':'Use a photo or your notes to explain what needs attention.'}</p></section><main className="companion-main" id="main-content" tabIndex={-1}>{started && <SavedNavigation repairId={selectedRepair?.id}/> }{!started ? <section className="start-here" aria-labelledby="start-heading">
   <div className="hub-start-heading"><h2 id="start-heading">What do you need help with?</h2><a className="hub-demo-link" href="/contractor-hub/?tour=home">Try the guided demo </a></div>
   <div className="find-contractor-primary"><a className="button" data-tour="directory" href="/contractors/">Find a contractor</a><p>Browse Detroit-area contractors by trade and location.</p></div>
   <div className="start-options">
    <button type="button" className="start-option" onClick={openPreparation}><strong>Prepare for a contractor call</strong><span>See what to ask and write down what you noticed.</span></button>
    <a className="start-option" href="/legacy/#quote"><strong>Understand a quote I received</strong><span>Review one quote or compare two.</span></a>
    <a className="start-option" href="/legacy/#manual"><strong>My home records</strong><span>Keep appliance models, repairs, warranties, and permits in one place.</span></a>
   </div>
  </section> : <div className="workspace"><aside className="repair-sidebar" aria-label="Repair tools">
   <section className="repair-categories" aria-labelledby="repair-categories-heading">
    <h2 id="repair-categories-heading">Repair categories</h2>
    <div className="repair-category-buttons">
     {trades.map(t=><button key={t} type="button" aria-pressed={trade===t} onClick={()=>changeTrade(t)}>{t}</button>)}
    </div>
   </section>
   <section className="contractor-search" aria-labelledby="contractor-search-heading">
    <h2 id="contractor-search-heading">Find a contractor</h2>
    <a href={`/contractors/index.html?trade=${encodeURIComponent(trade)}`}>Find {trade==='Electrical'?'an':'a'} {people[trade]} →</a>
   </section>
  </aside><section className="panel">{view==='questions'?<><h2>When you call {trade==='Electrical'?'an':'a'} {people[trade]}, you can ask:</h2>
   <div className="upload-card" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();upload(e.dataTransfer.files[0])}}><h3>Describe the repair</h3><p>Add a photo or write what you noticed.</p><div className="actions"><button data-tour="photo" onClick={()=>file.current?.click()} disabled={reading}>{reading?'Opening photo…':'Upload a photo'}</button><button className="secondary" data-tour="describe" onClick={()=>{setView('chat');setPhoto('')}}>Describe it without a photo</button></div><p className="small">Your photo won’t be sent to a contractor. JPG, PNG, WEBP, or GIF · Up to 10 MB.</p></div>
   <section className="utility-read-first" aria-labelledby="utility-read-heading"><h3 id="utility-read-heading">Check utilities before you call</h3><p>Confirm water, sewer, and electrical service before budgeting for repairs.</p><details className="hub-guidance-details"><summary>Connection checks and who to call</summary>
   <section className="utility-check" aria-labelledby="utility-check-heading">
    <h4 id="utility-check-heading">1. Check water, sewer, and electrical connections</h4>
    <p>In a DLBA survey, 49 of 73 buyers who reported needing utility work (67%) said they didn’t know about it when they bought their home.</p>
    <div className="utility-question"><strong>Ask on the call</strong><p>“Can you check which connections are working? If anything needs to be fixed or reconnected, can you put what needs to be done and how much it’ll cost in the quote?”</p></div>
   </section>
   {trade !== 'Plumbing' && <section className="utility-call-guide" aria-labelledby="utility-call-heading"><h4 id="utility-call-heading">2. {trade === 'Electrical' ? 'Electrical work: Who do I call first?' : 'Gas service: Who do I call first?'}</h4>
     <p><strong>Call DTE first</strong> if you need service turned on or the issue seems to be at the utility meter or service line. Ask what needs to be checked before service can be turned back on.</p>
     <p>{trade === 'Electrical' ? <><strong>Call a licensed electrician</strong> for the meter box, weatherhead, or wiring inside the house.</> : <><strong>Call a qualified contractor</strong> for a gas line from the meter into the house. Coordinate timing with DTE.</>}</p>
     <p><a href={trade === 'Electrical' ? 'https://www.dteenergy.com/content/dam/dteenergy/deg/website/common/quicklinks/help-center/yourGuide.pdf' : 'https://www.dteenergy.com/us/en/residential/service-request/electric/modify-service.html'}>DTE service responsibilities</a></p>
    </section>}
   </details></section>
   <section className="contractor-call-checklist" aria-labelledby="contractor-call-checklist-heading">
    <h3 id="contractor-call-checklist-heading">Questions to ask your contractor</h3>
    <p>Choose the questions that fit your repair. Keep the answers with your call notes.</p>
    <ol className="questions">{[...questions[trade],...finalQuestions].map(q=><li key={q}>{q}</li>)}</ol>
   </section><RepairResources/></>:view==='chat'?<><h2>Let’s explain what you noticed.</h2><div className={'chat-layout '+(!photo?'no-photo':'')}>{photo&&<figure><img className="uploaded" src={photo} alt="Your uploaded home repair photo"/><figcaption>{filename}{demoPhotoActive&&<> · Demo image, not a buyer’s home. <a href="https://www.guaranteedplumbingandheating.com/blog/common-causes-of-household-water-leaks/" target="_blank" rel="noreferrer">Photo source</a></>}</figcaption><button className="text-button" onClick={()=>file.current?.click()}>Change photo</button><button className="text-button" onClick={()=>{cancel();setPhoto('');setFilename('')}}>Remove photo</button></figure>}<div className="chat"><div className="ai-message"><strong>Repair Companion</strong><p>{photo?'Can you tell me what this photo shows?':'What would you like to explain to your contractor?'}</p><p>Where is the problem, what have you noticed, and when did it start? It’s okay if you don’t know what the part is called.</p></div>{!photo&&<div className="actions"><button type="button" className="secondary" onClick={()=>file.current?.click()} disabled={reading}>{reading?'Opening photo…':'Upload a photo'}</button></div>}<label htmlFor="context">Your description</label><textarea id="context" value={notes} readOnly={demoPhotoActive} onChange={e=>updateNotes(e.target.value)} maxLength={4000} placeholder={trade==='Electrical'?'For example: This is an outlet in my living room. It looked like this when I moved in.':trade==='Plumbing'?'For example: This pipe is under my kitchen sink. I noticed water there yesterday.':'For example: This is my furnace. The house is not getting warm.'}/><p className="small">{storage?'Your description is kept as a draft in this browser.':'Browser saving is unavailable. You can copy your message after you create it.'} Save the repair to keep your description, notes, and photos together in your account. </p><div className="photo-privacy" id="photo-review-privacy"><strong>Your photo and description won’t be sent to a contractor</strong><p>Use the notes to prepare for your call. Share only what you’re comfortable with. AI review processes your photo and description through U-M GPT Toolkit and its AI provider.</p></div>{configured===false&&!demoPhotoActive&&<p className="notice">Photo review is temporarily unavailable. You can still use your notes to make a message.</p>}<div className="actions"><button data-tour="photo-review" onClick={analyze} aria-describedby="photo-review-privacy" disabled={busy||!photo||(!demoPhotoActive&&configured!==true)}>{busy?'Reviewing your photo…':'Review photo + description'}</button><button className="secondary" data-tour="notes" onClick={manual} disabled={busy}>Use my notes to make a message</button></div></div></div><div className="footer-actions actions"><button className="secondary" onClick={()=>{cancel();setView('questions')}}>← Back to call questions</button></div></>:<RepairHistory demo={demoPhotoActive} trade={trade} notes={notes} message={result} photo={photo} record={selectedRepair} onNewPhoto={startNewPhotoReview} onSaved={item=>{setSelectedRepair(item);setPhoto('')}}>
  <div className="record-message"><div className="record-section-heading"><label htmlFor="summary">{kind==='Private photo review' ? 'What the photo may show' : 'Your saved description and draft'}</label><span className="small">{kind==='Private photo review'?'AI-assisted photo review':'Check and edit before sharing'}</span></div>
  {demoPhotoActive&&<p className="notice">Sample photo review for this demo. No AI request was made and nothing has been sent to a contractor.</p>}<textarea className="summary" id="summary" value={result} maxLength={12000} onChange={e=>setResult(e.target.value)}/>
  <p className="notice"><strong>For your own reference.</strong> This tool does not send anything to a contractor. Review the notes and have a contractor confirm the issue in person.</p>
  <div className="message-tools"><button type="button" className="text-button" onClick={copy}>Copy text</button><button type="button" className="text-button" onClick={download}>Download text</button></div></div>
 </RepairHistory>}{error&&<p className="error" role="alert">{error}</p>}{status&&<p className="status" role="status">{status}</p>}<input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>upload(e.target.files?.[0])}/></section></div>}{!started && <section className="home-saved-navigation" aria-labelledby="saved-work-heading"><h2 id="saved-work-heading">Saved work</h2><SavedNavigation savedOnly/></section>}<footer>Student prototype for Detroit homeowners · Not an official DLBA service</footer></main></div>;
}
