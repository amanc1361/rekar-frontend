'use client';

import { listJournalAttachmentsAction } from '../actions/journal_attachments';

/**
 * پیوست‌های یک سند، آماده برای چاپ بعد از همان سند.
 *
 * همه‌چیز پیش از باز شدن پنجره‌ی چاپ بارگذاری می‌شود تا صفحه‌ی ناقص چاپ
 * نشود: تصویرها به data URL و PDFها صفحه‌به‌صفحه با pdf.js به تصویر
 * تبدیل می‌شوند (iframe/embed در چاپ مرورگر قابل‌اتکا نیست). Word و Excel
 * را مرورگر نمی‌تواند چاپ کند؛ فقط نامشان با یادداشت می‌آید.
 */
export type PrintAttachment = {
  name: string;
  /** صفحه‌های قابل چاپ (data URL)؛ خالی = غیرقابل چاپ */
  pages: string[];
  /** دلیل غیرقابل چاپ بودن */
  note?: string;
};

const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_PDF_PAGES = 30;

const extOf = (name: string) => (name.match(/\.[^.]+$/)?.[0] ?? '').toLowerCase();

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function renderPdfPages(data: ArrayBuffer): Promise<{ pages: string[]; truncated: boolean }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data) }).promise;
  const count = Math.min(doc.numPages, MAX_PDF_PAGES);
  const pages: string[] = [];
  for (let i = 1; i <= count; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 2 }); // وضوح مناسب چاپ
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    await page.render({ canvasContext: ctx, viewport }).promise;
    pages.push(canvas.toDataURL('image/jpeg', 0.9));
    page.cleanup();
  }
  await doc.destroy();
  return { pages, truncated: doc.numPages > MAX_PDF_PAGES };
}

export async function loadPrintAttachments(tenantId: string, entryId: string): Promise<PrintAttachment[]> {
  const list = await listJournalAttachmentsAction(tenantId, entryId);
  if (list.status !== 'success') return [];
  const out: PrintAttachment[] = [];
  for (const a of list.data.items) {
    const ext = extOf(a.file_name);
    const url = `/api/accounting/journal/${entryId}/attachments/${a.id}?tenantId=${tenantId}`;
    const printable = IMAGE_EXT.includes(ext) || ext === '.pdf';
    if (!printable) {
      out.push({ name: a.file_name, pages: [], note: 'قابل چاپ نیست — از صفحه‌ی سند دانلود کنید' });
      continue;
    }
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      if (ext === '.pdf') {
        const { pages, truncated } = await renderPdfPages(await res.arrayBuffer());
        out.push({ name: a.file_name, pages, note: truncated ? `فقط ${MAX_PDF_PAGES} صفحه‌ی اول چاپ شد` : undefined });
      } else {
        out.push({ name: a.file_name, pages: [await blobToDataURL(await res.blob())] });
      }
    } catch {
      out.push({ name: a.file_name, pages: [], note: 'بارگذاری برای چاپ ناموفق بود' });
    }
  }
  return out;
}
