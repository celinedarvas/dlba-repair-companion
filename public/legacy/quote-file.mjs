const maxBytes = 10 * 1024 * 1024;
const maxPages = 40;
const imageTypes = {jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp'};
const pendingScans = new WeakMap();

export async function readQuoteFile(file, status, isCurrent, options = {}) {
  pendingScans.get(status)?.();
  if (file.size > maxBytes) throw new Error('Choose a file under 10 MB.');
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt')) {
    const text = (await file.text()).trim();
    if (!text) throw new Error('This text file is empty. Choose another file or paste the quote.');
    return text;
  }
  const extension = name.split('.').pop();
  const imageType = Object.hasOwn(imageTypes, extension) ? imageTypes[extension] : null;
  if (imageType) {
    if(options.allowScan===false)throw new Error('Use the supplied sample PDF in this demo.');
    return scanQuote(file, imageType, status, isCurrent);
  }
  if (!name.endsWith('.pdf')) throw new Error('Choose a PDF, TXT, JPG, PNG, or WebP file.');
  const {text,needsScan} = await readPdf(await file.arrayBuffer());
  if (text && !needsScan) return text;
  if(options.allowScan===false)throw new Error('Use the supplied sample PDF in this demo. Scanned files are not processed here.');
  return scanQuote(file, 'application/pdf', status, isCurrent);
}

async function readPdf(data) {
  const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const task = pdfjs.getDocument({ data, isEvalSupported: false });
  try {
    let pdf;
    try {
      pdf = await task.promise;
    } catch (error) {
      if (error.name === 'PasswordException') throw new Error('This PDF is password-protected. Use an unlocked copy or paste the quote.');
      throw new Error('Could not open this PDF. Try another file or paste the quote.');
    }
    if (pdf.numPages > maxPages) throw new Error('Choose a PDF with 40 pages or fewer.');
    const pages = [];
    let needsScan=false;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      const text=content.items.map(item => (item.str ?? '') + (item.hasEOL ? '\n' : ' ')).join('').trim();
      if(text.length<40)needsScan=true;
      pages.push(text);
    }
    return {text:pages.join('\n\n').trim(),needsScan};
  } finally {
    await task.destroy();
  }
}


async function pdfImages(file) {
 const pdfjs=await import('./vendor/pdfjs/pdf.min.mjs');
 pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.min.mjs',import.meta.url).href;
 const task=pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
 try{
  const pdf=await task.promise;if(pdf.numPages>12)throw Error('For a scanned PDF, upload 12 pages or fewer. You can also paste the quote text.');
  const images=[];
  for(let number=1;number<=pdf.numPages;number++){
   const page=await pdf.getPage(number),base=page.getViewport({scale:1});
   const viewport=page.getViewport({scale:Math.min(2,1600/Math.max(base.width,base.height))});
   const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
   await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
   if(!blob)throw Error('This scanned page could not be opened. Try another copy.');
   images.push({blob,name:'page-'+number+'.jpg'});canvas.width=canvas.height=0;page.cleanup();
  }
  if(images.reduce((sum,image)=>sum+image.blob.size,0)>maxBytes)throw Error('The scanned pages are too large. Try fewer pages or paste the text.');
  return images;
 }finally{await task.destroy();}
}
function scanQuote(file,type,status,isCurrent) {
 if(!isCurrent())return Promise.reject(Error('Upload replaced.'));
 const panel=document.createElement('div');panel.className='quote-scan';
 const help=document.createElement('p');help.className='fine';help.textContent='This quote is a scan. We can read it using your saved AI connection. Remove or cover personal details before continuing.';
 const button=document.createElement('button');button.type='button';button.textContent='Read this scan';
 const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary';cancel.textContent='Cancel';
 const actions=document.createElement('div');actions.className='quote-actions';actions.append(button,cancel);panel.append(help,actions);status.after(panel);status.textContent=file.name+' is ready to read.';
 return new Promise((resolve,reject)=>{
  const controller=new AbortController();
  function close(){panel.remove();pendingScans.delete(status);}
  function cancelScan(){controller.abort();close();reject(Error('Upload canceled. You can paste the quote instead.'));}
  pendingScans.set(status,cancelScan);cancel.onclick=cancelScan;
  button.onclick=async()=>{
   if(!isCurrent()){cancelScan();return;}button.disabled=true;status.textContent='Reading your quote…';
   try{
    const images=type==='application/pdf'?await pdfImages(file):[{blob:file.slice(0,file.size,type),name:file.name}];
    if(controller.signal.aborted||!isCurrent()){cancelScan();return;}
    const form=new FormData();for(const image of images)form.append('file',image.blob,image.name);
    const response=await fetch('/api/quote-scan',{method:'POST',body:form,signal:AbortSignal.any([controller.signal,AbortSignal.timeout(70000)])});
    const result=await response.json();if(!response.ok)throw Error(result.error||'Could not read this scan.');
    if(!isCurrent()){cancelScan();return;}close();resolve(result.text);
   }catch(error){if(controller.signal.aborted)return;status.textContent=error.name==='TimeoutError'?'Reading this scan is taking too long. Try again, or paste the text instead.':error.message||'Could not read the scan. You can paste the quote text instead.';button.disabled=false;}
  };
 });
}
