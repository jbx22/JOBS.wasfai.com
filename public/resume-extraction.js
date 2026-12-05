import { assessResumeText, decodeResumeText, resumeContacts } from "./resume-text-quality.js";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_XML_BYTES = 12 * 1024 * 1024;
const MAX_PDF_PAGES = 100;
const MAX_OCR_PAGES = 8;
const OCR_DIR = new URL('./vendor/resume/ocr-5.1.1/', import.meta.url).href;

const messages = {
  RESUME_FILE_EMPTY: 'الملف فارغ. اختر نسخة تحتوي على نص السيرة.',
  RESUME_FILE_TOO_LARGE: 'الحد الأقصى لحجم ملف السيرة 10 ميبيبايت. صغّر حجم الملف أو الصق نصه.',
  RESUME_FILE_TYPE: 'اختر ملف PDF أو DOCX أو TXT أو MD.',
  RESUME_FILE_BINARY: 'تعذرت قراءة الملف كنص. احفظه بترميز UTF-8 أو Unicode ثم أعد رفعه، أو استخدم PDF أو DOCX.',
  DOC_LEGACY_UNSUPPORTED: 'ملف DOC القديم غير مدعوم. احفظه بصيغة DOCX أو PDF ثم أعد رفعه.',
  DOCX_INVALID: 'تعذرت قراءة مستند Word. افتحه ثم احفظ نسخة DOCX جديدة أو الصق النص.',
  DOCX_TOO_LARGE: 'يتجاوز نص مستند Word حد القراءة. ارفع نسخة أقصر أو الصق نص السيرة.',
  PDF_PASSWORD: 'ملف PDF محمي بكلمة مرور. ارفع نسخة يمكنك قراءتها دون كلمة مرور.',
  PDF_PAGE_LIMIT: 'يقبل قارئ PDF حتى 100 صفحة. ارفع صفحات السيرة فقط.',
  OCR_PAGE_LIMIT: 'يقبل التعرف الضوئي حتى 8 صفحات مصوّرة. اختر الصفحات المطلوبة أو الصق النص.',
  OCR_TIMEOUT: 'استغرقت قراءة الصفحة المصوّرة وقتاً طويلاً. جرّب ملفاً أقل دقة أو الصق النص.',
  RESUME_TEXT_DAMAGED: 'بعض النص المستخرج غير مقروء. ارفع نسخة أوضح أو الصق النص الصحيح قبل المتابعة.',
  OCR_UNREADABLE: 'تعذرت قراءة الصفحات المصوّرة. جرّب صورة أوضح داخل PDF أو الصق النص.',
};

function failure(code) {
  return Object.assign(new Error(code), { code });
}

export function resumeExtractionErrorMessage(error) {
  return messages[error?.code] || 'تعذرت قراءة السيرة. جرّب نسخة PDF أو DOCX سليمة أو الصق النص.';
}

export async function extractResumeFileText(file, onProgress = () => {}) {
  if (!file?.size) throw failure('RESUME_FILE_EMPTY');
  if (file.size > MAX_FILE_BYTES) throw failure('RESUME_FILE_TOO_LARGE');
  const extension = file.name.split('.').pop().toLowerCase();
  if (extension === 'pdf') return extractPdf(file, onProgress);
  if (extension === 'docx') return extractDocx(file);
  if (extension === 'doc') throw failure('DOC_LEGACY_UNSUPPORTED');
  if (!['txt', 'md', 'text'].includes(extension)) throw failure('RESUME_FILE_TYPE');
  const bytes = new Uint8Array(await file.arrayBuffer());
  try { return decodeResumeText(bytes).trim(); }
  catch { throw failure('RESUME_FILE_BINARY'); }
}

// Cap the inflated XML while streaming, even if the ZIP directory reports a different size.
async function readWordXml(entry, budget) {
  if (!entry) throw failure('DOCX_INVALID');
  const text = await new Promise((resolve, reject) => {
    const stream = entry.internalStream('uint8array');
    const parts = [];
    const decoder = new TextDecoder();
    stream.on('data', (chunk) => {
      budget.remaining -= chunk.byteLength;
      if (budget.remaining < 0) {
        stream.pause();
        reject(failure('DOCX_TOO_LARGE'));
        return;
      }
      parts.push(decoder.decode(chunk, { stream: true }));
    });
    stream.on('error', reject);
    stream.on('end', () => resolve(parts.join('') + decoder.decode()));
    stream.resume();
  });
  const xml = new DOMParser().parseFromString(text, 'application/xml');
  if (xml.querySelector('parsererror')) throw failure('DOCX_INVALID');
  return xml;
}

function wordParagraphs(xml) {
  // Exclude XML field instructions and deleted text. Keep real paragraph, tab and line boundaries.
  const word = xml.documentElement.namespaceURI;
  return Array.from(xml.getElementsByTagNameNS(word, 'p'), (paragraph) => {
    let text = '';
    for (const node of paragraph.getElementsByTagNameNS(word, '*')) {
      if (node.localName === 't') text += node.textContent;
      if (node.localName === 'tab') text += '\t';
      if (node.localName === 'br' || node.localName === 'cr') text += '\n';
    }
    return text.replace(/\u00a0/g, ' ').trim();
  }).filter(Boolean).join('\n');
}

async function extractDocx(file) {
  // The upstream browser bundle exposes JSZip on window; its script is loaded only for DOCX.
  await import('./vendor/resume/jszip-3.10.1/jszip.min.js');
  const budget = { remaining: MAX_XML_BYTES };
  try {
    const zip = await globalThis.JSZip.loadAsync(await file.arrayBuffer());
    const body = await readWordXml(zip.file('word/document.xml'), budget);
    if (body.documentElement.localName !== 'document') throw failure('DOCX_INVALID');
    const references = [...body.getElementsByTagName('*')].filter(el => ['headerReference','footerReference'].includes(el.localName));
    const before = [], after = [];
    if (references.length) {
      const relationships = await readWordXml(zip.file('word/_rels/document.xml.rels'), budget);
      const ids = new Set(references.map(el => [...el.attributes].find(attr => attr.localName === 'id')?.value));
      for (const rel of relationships.getElementsByTagNameNS('*', 'Relationship')) {
        if (!ids.has(rel.getAttribute('Id')) || rel.getAttribute('TargetMode') === 'External') continue;
        const kind = rel.getAttribute('Type')?.split('/').pop();
        if (kind !== 'header' && kind !== 'footer') continue;
        // Resolve only ZIP member names. Relationships never trigger network requests.
        const relative = new URL(rel.getAttribute('Target'), 'https://word.invalid/word/document.xml');
        if (relative.origin !== 'https://word.invalid') continue;
        const name = decodeURIComponent(relative.pathname.slice(1));
        const text = wordParagraphs(await readWordXml(zip.file(name), budget));
        (kind === 'header' ? before : after).push(text);
      }
    }
    return [...before, wordParagraphs(body), ...after].filter(Boolean).join('\n\n');
  } catch (error) { throw error?.code ? error : failure('DOCX_INVALID'); }
}

function pdfPageText(items) {
  const rows = [];
  for (const item of items) {
    const text = item.str?.replace(/[\uFB50-\uFDFF\uFE70-\uFEFC]/gu, letter => letter.normalize('NFKC')).trim();
    if (!text) continue;
    const [, , , , x, y] = item.transform;
    let row = rows.find(candidate => Math.abs(candidate.y - y) < 3);
    if (!row) {
      row = { y, parts: [] };
      rows.push(row);
    }
    row.parts.push({ text, x, width: Math.abs(item.width), height: Math.abs(item.height), rtl: item.dir === 'rtl' });
  }
  return rows.sort((a, b) => b.y - a.y).map(row => {
    const rtl = row.parts.some(part => part.rtl);
    row.parts.sort((a, b) => rtl ? b.x - a.x : a.x - b.x);
    return row.parts.map((part, index) => {
      if (!index) return part.text;
      const previous = row.parts[index - 1];
      const gap = previous.x - part.x - part.width;
      // Some RTL fonts emit a separate item for each glyph. Keep word gaps while
      // rejoining touching Arabic glyphs. PDF.js already orders letters within each item.
      const touchingGlyphs = rtl && previous.rtl && part.rtl
        && Math.abs(gap) <= Math.min(previous.height, part.height) * 0.1
        && /^\p{Script=Arabic}/u.test(part.text) && /\p{Script=Arabic}\p{M}*$/u.test(previous.text)
        && [previous, part].some(fragment => /^\p{Script=Arabic}\p{M}*$/u.test(fragment.text));
      return (touchingGlyphs ? '' : ' ') + part.text;
    }).join('');
  }).join('\n');
}

async function needsOcr(page, text, items, ops) {
  const quality = assessResumeText(text);
  if (quality.damaged) return true;
  const height = Math.abs(page.view[3] - page.view[1]);
  let minY = Infinity, maxY = -Infinity;
  for (const item of items) {
    if (!item.str?.trim()) continue;
    minY = Math.min(minY, item.transform[5]);
    maxY = Math.max(maxY, item.transform[5]);
  }
  // A résumé may have a short, genuine header or footer above a full-page scanned body.
  if (quality.readable && quality.usefulWords >= 28 && maxY - minY > height * 0.45) return false;
  const marks = await page.getOperatorList();
  const area = Math.abs((page.view[2] - page.view[0]) * height);
  let scaleArea = 1;
  const stack = [];
  const imageOps = new Set([ops.paintImageXObject, ops.paintInlineImageXObject, ops.paintImageXObjectRepeat, ops.paintImageMaskXObject]);
  for (let i = 0; i < marks.fnArray.length; i++) {
    const op = marks.fnArray[i];
    if (op === ops.save || op === ops.paintFormXObjectBegin) stack.push(scaleArea);
    if (op === ops.restore || op === ops.paintFormXObjectEnd) scaleArea = stack.pop() ?? 1;
    const transform = op === ops.transform ? marks.argsArray[i] : op === ops.paintFormXObjectBegin ? marks.argsArray[i]?.[0] : null;
    if (transform) {
      const [a, b, c, d] = transform;
      scaleArea *= Math.abs(a * d - b * c);
    }
    if (imageOps.has(op) && (scaleArea >= area * 0.20 || !quality.usefulWords)) return true;
    if (!quality.readable && op === ops.constructPath) return true;
  }
  return false;
}

async function startOcr(onProgress) {
  const { default: Tesseract } = await import('./vendor/resume/ocr-5.1.1/tesseract.esm.min.js');
  // v5 reports language/initialization failures through errorHandler as well as its returned promise.
  return new Promise((resolve, reject) => {
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      reject(failure('OCR_TIMEOUT'));
    }, 120_000);
    Tesseract.createWorker(['ara', 'eng'], 1, {
      workerPath: OCR_DIR + 'worker.min.js', workerBlobURL: false,
      corePath: OCR_DIR + 'tesseract-core-lstm.wasm.js', langPath: OCR_DIR,
      errorHandler: () => { clearTimeout(timer); reject(failure('OCR_UNREADABLE')); },
      logger: ({ status, progress }) => {
        if (status === 'recognizing text') onProgress(`جاري التعرّف على نص الصفحة: ${Math.round(progress * 100)}٪`);
      },
    }).then(worker => {
      clearTimeout(timer);
      if (timedOut) worker.terminate();
      else resolve(worker);
    }, error => { clearTimeout(timer); reject(error); });
  });
}

function lineKey(value) {
  return value.normalize('NFKC').replace(/[\u061c\u200e\u200f\u0640]/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function hasVisibleInk(canvas) {
  // Downsampling avoids allocating a second full-resolution image on mobile.
  const preview = document.createElement('canvas');
  preview.width = preview.height = 96;
  const ctx = preview.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, 96, 96);
  const pixels = ctx.getImageData(0, 0, 96, 96).data;
  return pixels.some((value, index) => index % 4 !== 3 && value < 243);
}

async function recognizeRegion(page, worker, from, through, maxPixels) {
  const size = page.getViewport({ scale: 1 });
  const fraction = through - from;
  const targetScale = fraction === 1 ? 2 : 3;
  const scale = Math.min(targetScale, Math.sqrt(maxPixels / (size.width * size.height * fraction)),
    3072 / size.width, 3072 / (size.height * fraction));
  const viewport = page.getViewport({ scale });
  const top = Math.floor(viewport.height * from);
  const canvas = document.createElement('canvas');
  let timer;
  try {
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height * through) - top);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw failure('OCR_UNREADABLE');
    await page.render({ canvasContext: context, viewport, transform: [1, 0, 0, 1, 0, -top], background: '#ffffff' }).promise;
    if (!hasVisibleInk(canvas)) return { text: '', blank: true, confidence: 0 };
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(failure('OCR_TIMEOUT')), 90_000);
    });
    // Skip expensive hOCR, TSV and word boxes. Mean confidence is available independently.
    const { data } = await Promise.race([worker.recognize(canvas, {}, { text: true, blocks: false, hocr: false, tsv: false }), timeout]);
    return { text: data.text.trim(), blank: false, confidence: Number(data.confidence) || 0 };
  } finally {
    clearTimeout(timer);
    canvas.width = canvas.height = 1;
  }
}

function usableOcr(result) {
  const q = assessResumeText(result.text);
  return result.confidence >= 38 && q.usefulWords > 0 && !q.damaged && q.score >= 45;
}

async function recoverPage(page, worker, native) {
  const mobile = globalThis.matchMedia?.('(pointer: coarse)').matches || navigator.deviceMemory <= 4;
  const maxPixels = mobile ? 1_500_000 : 3_000_000;
  let first;
  try { first = await recognizeRegion(page, worker, 0, 1, maxPixels); } catch (error) {
    if (error?.code === 'OCR_TIMEOUT') throw error;
    // A failed full-page canvas can still fit as sequential cropped bands.
  }
  if (first?.blank && !native.trim()) return '';
  const nativeQuality = assessResumeText(native);
  const firstQuality = assessResumeText(first?.text);
  let recognized = first && usableOcr(first) && (!nativeQuality.damaged || firstQuality.usefulWords >= 4) ? first.text : '';

  if (!recognized) {
    const lines = new Map();
    for (const [from, through] of [[0, 0.54], [0.46, 1]]) {
      const band = await recognizeRegion(page, worker, from, through, maxPixels);
      if (usableOcr(band)) {
        for (const line of band.text.split('\n')) if (line.trim()) lines.set(lineKey(line), line.trim());
      }
    }
    recognized = [...lines.values()].join('\n');
  }
  if (!recognized) {
    if (nativeQuality.readable && !nativeQuality.damaged) return native;
    throw failure('RESUME_TEXT_DAMAGED');
  }
  const seen = lineKey(recognized);
  // Never put the broken hidden layer back ahead of the recovered text. Keep genuine contact
  // details and missed readable native lines if the native layer itself was trustworthy.
  const preserved = new Set(resumeContacts(native));
  if (!nativeQuality.damaged) {
    for (const line of native.split('\n')) {
      const q = assessResumeText(line);
      if (q.usefulWords >= 2 && !q.damaged && !/[�\uE000-\uF8FF]|cid:\d+/iu.test(line)) preserved.add(line.trim());
    }
  }
  return [...preserved].filter(line => !seen.includes(lineKey(line))).concat(recognized).join('\n');
}

async function extractPdf(file, onProgress) {
  const pdfjs = await import('./vendor/resume/pdfjs-4.10.38/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/resume/pdfjs-4.10.38/pdf.worker.min.mjs', import.meta.url).href;
  const loading = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false, useSystemFonts: true });
  let worker;
  try {
    const pdf = await loading.promise;
    if (pdf.numPages > MAX_PDF_PAGES) throw failure('PDF_PAGE_LIMIT');
    const parts = [];
    let ocrCount = 0;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      try {
        // Some fonts break PDF.js text extraction even though the page itself can render.
        const content = await page.getTextContent().catch(() => null);
        let text = content ? pdfPageText(content.items) : '';
        if (!content || await needsOcr(page, text, content.items, pdfjs.OPS)) {
          if (++ocrCount > MAX_OCR_PAGES) throw failure('OCR_PAGE_LIMIT');
          onProgress(`جاري قراءة الصفحة المصوّرة ${number} من ${pdf.numPages} بالعربية والإنجليزية...`);
          worker ??= await startOcr(onProgress);
          text = await recoverPage(page, worker, text);
        }
        if (text) parts.push(text);
      } finally { page.cleanup(); }
    }
    if (!parts.length && ocrCount) throw failure('OCR_UNREADABLE');
    const text = parts.join('\n\n');
    if (assessResumeText(text).damaged) throw failure('RESUME_TEXT_DAMAGED');
    return text;
  } catch (error) {
    if (error?.name === 'PasswordException') throw failure('PDF_PASSWORD');
    throw error;
  } finally {
    try { await worker?.terminate(); } finally { await loading.destroy(); }
  }
}
