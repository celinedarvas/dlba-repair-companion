const maxBytes = 10 * 1024 * 1024;
const maxPages = 40;

export async function readQuoteFile(file) {
  if (file.size > maxBytes) throw new Error('Choose a file under 10 MB.');
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt')) {
    const text = (await file.text()).trim();
    if (!text) throw new Error('This text file is empty. Choose another file or paste the quote.');
    return text;
  }
  if (!name.endsWith('.pdf')) throw new Error('Choose a PDF or TXT file.');
  return readPdf(await file.arrayBuffer());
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
    if (!pages.some(Boolean)) throw new Error('No selectable text found. If this is a scan or photo, paste the quote text instead.');
    return pages.join('\n\n').trim();
  } finally {
    await task.destroy();
  }
}
