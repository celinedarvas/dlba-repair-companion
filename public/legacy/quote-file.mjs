const maxBytes = 10 * 1024 * 1024;
const maxPages = 40;
const imageTypes = {jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp'};
const pendingScans = new WeakMap();

export async function readQuoteFile(file, status, isCurrent) {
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
  if (imageType) return scanQuote(file, imageType, status, isCurrent);
  if (!name.endsWith('.pdf')) throw new Error('Choose a PDF, TXT, JPG, PNG, or WebP file.');
  const text = await readPdf(await file.arrayBuffer());
  if (text) return text;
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
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      pages.push(content.items.map(item => (item.str ?? '') + (item.hasEOL ? '\n' : ' ')).join('').trim());
    }
    return pages.join('\n\n').trim();
  } finally {
    await task.destroy();
  }
}


function scanQuote(file, type, status, isCurrent) {
  if (!isCurrent()) return Promise.reject(new Error('Upload replaced.'));
  const panel = document.createElement('div');
  panel.className = 'quote-scan';
  const help = document.createElement('p');
  help.className = 'fine';
  help.textContent = 'This file needs Gemini to read it. “Read with Gemini” sends the file to Google. Cover any private details before you send it.';
  const label = document.createElement('label');
  label.textContent = 'Gemini API key (if needed)';
  const key = document.createElement('input');
  key.type = 'password';
  key.autocomplete = 'off';
  key.spellcheck = false;
  key.maxLength = 4096;
  label.append(key);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Read with Gemini';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'secondary';
  cancel.textContent = 'Cancel';
  const actions = document.createElement('div');
  actions.className = 'quote-actions';
  actions.append(button, cancel);
  panel.append(help, label, actions);
  status.after(panel);
  status.textContent = file.name + ' is ready to read.';

  return new Promise((resolve, reject) => {
    const controller = new AbortController();
    function close() {
      key.value = '';
      panel.remove();
      pendingScans.delete(status);
    }
    function cancelScan() {
      controller.abort();
      close();
      reject(new Error('Upload canceled. You can paste the quote below.'));
    }
    pendingScans.set(status, cancelScan);
    cancel.onclick = cancelScan;
    button.onclick = async () => {
      if (!isCurrent()) { cancelScan(); return; }
      button.disabled = true;
      status.textContent = 'Reading your quote…';
      try {
        const form = new FormData();
        form.append('file', file.slice(0, file.size, type), file.name);
        form.append('geminiApiKey', key.value.trim());
        key.value = '';
        const response = await fetch('/api/quote-scan', {
          method: 'POST', body: form, signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (!isCurrent()) { cancelScan(); return; }
        close();
        resolve(result.text);
      } catch (error) {
        if (controller.signal.aborted) return;
        status.textContent = error.message || 'Couldn’t read the file. You can paste the quote below.';
        button.disabled = false;
      }
    };
  });
}
