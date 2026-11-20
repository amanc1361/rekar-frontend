'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { InvoiceKind } from './types';

export function invoiceAttachmentUrl(kind: InvoiceKind, tenantId: string, id: string) {
  return `/api/store/invoices/${kind}/${encodeURIComponent(id)}/attachment?${new URLSearchParams({ tenantId })}`;
}

export function PdfPreview({ data }: { data: ArrayBuffer }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    let task: ReturnType<typeof import('pdfjs-dist')['getDocument']> | undefined;
    void (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        if (!active) return;
        pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
        task = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), isEvalSupported: false, useWorkerFetch: false, maxImageSize: 16_000_000 });
        const loaded = await task.promise;
        if (loaded.numPages > 1000) throw new Error('too many pages');
        if (active) setDoc(loaded);
      } catch { if (active) setError('این PDF قابل پیش‌نمایش نیست؛ ممکن است خراب یا رمزدار باشد.'); }
    })();
    return () => { active = false; void task?.destroy(); };
  }, [data]);
  useEffect(() => {
    if (!doc) return;
    let active = true;
    let render: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | undefined;
    void (async () => {
      try {
        const pdfPage = await doc.getPage(page);
        if (!active || !canvas.current) return;
        const original = pdfPage.getViewport({ scale: 1 });
        if (!Number.isFinite(original.width) || !Number.isFinite(original.height) || original.width <= 0 || original.height <= 0) throw new Error('invalid page dimensions');
        const scale = Math.min(1.5, 1400 / original.width, 2000 / original.height, Math.sqrt(4_000_000 / (original.width * original.height)));
        const viewport = pdfPage.getViewport({ scale });
        if (!Number.isFinite(scale) || scale <= 0) throw new Error('invalid dimensions');
        const el = canvas.current;
        el.width = Math.min(1400, Math.max(1, Math.ceil(viewport.width))); el.height = Math.min(2000, Math.max(1, Math.ceil(viewport.height)));
        const ctx = el.getContext('2d'); if (!ctx) throw new Error('canvas unavailable');
        render = pdfPage.render({ canvasContext: ctx, viewport });
        await render.promise; pdfPage.cleanup();
      } catch { if (active) setError('نمایش این صفحه از PDF ناموفق بود.'); }
    })();
    return () => { active = false; render?.cancel(); };
  }, [doc, page]);
  return <div className="space-y-3">
    {error ? <Alert variant="danger">{error}</Alert> : !doc && <p role="status">در حال آماده‌سازی PDF…</p>}
    {doc && <div className="flex items-center justify-center gap-3">
      <Button type="button" size="sm" variant="secondary" aria-label="صفحه قبل" disabled={page === 1} onClick={() => setPage((p) => p - 1)}><ChevronRight size={16} /></Button>
      <span>صفحه {page.toLocaleString('fa-IR')} از {doc.numPages.toLocaleString('fa-IR')}</span>
      <Button type="button" size="sm" variant="secondary" aria-label="صفحه بعد" disabled={page === doc.numPages} onClick={() => setPage((p) => p + 1)}><ChevronLeft size={16} /></Button>
    </div>}
    <canvas ref={canvas} aria-label={`صفحه ${page} پیوست PDF`} className="mx-auto max-w-full bg-white" />
  </div>;
}

export function InvoiceAttachmentPreview({ kind, tenantId, invoice, onClose }: {
  kind: InvoiceKind; tenantId: string; invoice: { id: string; attachment_name: string }; onClose: () => void;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [media, setMedia] = useState<{ type: string; data: ArrayBuffer } | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const url = invoiceAttachmentUrl(kind, tenantId, invoice.id);
  useEffect(() => {
    const el = dialog.current; el?.showModal();
    return () => el?.close();
  }, []);
  useEffect(() => {
    const abort = new AbortController(); let objectUrl: string | undefined;
    void (async () => {
      try {
        const res = await fetch(url, { cache: 'no-store', signal: abort.signal });
        if (!res.ok) { const body = await res.json().catch(() => null); throw new Error(body?.error ?? 'دریافت پیوست ناموفق بود'); }
        const type = (res.headers.get('content-type') ?? '').split(';')[0].trim();
        const data = await res.arrayBuffer();
        if (data.byteLength > (kind === 'purchase' ? 10 * 1024 * 1024 : 400 * 1024)) throw new Error('حجم پیوست بیش از حد مجاز است');
        if (abort.signal.aborted) return;
        if (['image/jpeg', 'image/png', 'image/webp'].includes(type)) {
          objectUrl = URL.createObjectURL(new Blob([data], { type })); setImageUrl(objectUrl);
        }
        setMedia({ type, data });
      } catch (e) { if (!abort.signal.aborted) setError(e instanceof Error ? e.message : 'دریافت پیوست ناموفق بود'); }
    })();
    return () => { abort.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [url, kind]);
  return createPortal(<dialog ref={dialog} aria-labelledby={titleId} onCancel={onClose}
    className="m-auto max-h-[90vh] w-[min(70rem,95vw)] rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-black/50">
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-[var(--border-primary)] bg-[var(--bg-primary)] p-3">
      <h2 id={titleId} className="min-w-0 flex-1 truncate font-semibold">{invoice.attachment_name}</h2>
      <a href={url} download={invoice.attachment_name} className="flex items-center gap-1 text-sm text-[var(--color-brand-600)]"><Download size={15} /> دانلود</a>
      <Button type="button" variant="ghost" size="sm" aria-label="بستن پیش‌نمایش پیوست" onClick={onClose}><X size={18} /></Button>
    </div>
    <div className="p-4">
      {error ? <Alert variant="danger">{error}</Alert> : !media ? <p role="status">در حال دریافت پیوست…</p>
        : media.type === 'application/pdf' ? <PdfPreview data={media.data} />
        : imageUrl ? <img src={imageUrl} alt={invoice.attachment_name} className="mx-auto max-h-[75vh] max-w-full object-contain" onError={() => setError('تصویر قابل نمایش نیست')} />
        : <p>این نوع فایل پیش‌نمایش ندارد. برای مشاهده، فایل را دانلود کنید.</p>}
    </div>
  </dialog>, document.body);
}
