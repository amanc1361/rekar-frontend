'use client';

// صفحه‌ی عمومی سند (بدون ورود): همان قالب و صفحه‌بندی چاپ شرکت؛ چاپ یا ذخیره‌ی PDF با مرورگر

import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { DocumentPreview, DocumentPrintSheets, type PrintCompany, type PrintDoc } from '@/features/store/print/DocumentPrintSheets';
import { invoicePrintDoc, returnPrintDoc } from '@/features/store/print/builders';
import { normalizeConfig } from '@/features/printtemplates/presets';
import type { Invoice } from '@/features/store/invoices/types';
import type { Return } from '@/features/store/returns/types';
import type { Party } from '@/features/store/parties/types';
import type { PublicShare } from './actions';

/** حالت PDF (برای Chrome سرور): فقط نسخه‌ی چاپی، بدون پنجره‌ی چاپ مرورگر */
export function SharedDocPdf({ data }: { data: PublicShare }) {
  const { doc, company, template } = useShared(data);
  const [ready, setReady] = useState(false);
  useEffect(() => { window.print = () => {}; setReady(true); }, []);
  return ready ? <DocumentPrintSheets size="a4" company={company} doc={doc} template={template} onDone={() => {}} /> : null;
}

function useShared(data: PublicShare) {
  const template = useMemo(() => (data.template ? normalizeConfig(data.template) : null), [data.template]);
  const company = data.company as unknown as PrintCompany;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: PrintDoc<any> = useMemo(() => {
    const party = data.party as unknown as Party;
    // مانده‌ی حساب مشتری در صفحه‌ی عمومی نمایش داده نمی‌شود (لینک ممکن است دست دیگری برسد)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const base: PrintDoc<any> = data.doc_type === 'sale_return' || data.doc_type === 'purchase_return'
      ? returnPrintDoc(data.doc_type === 'sale_return' ? 'sale' : 'purchase', data.doc as Return, party)
      : invoicePrintDoc(data.doc_type, data.doc as Invoice, party, null);
    const custom = data.custom.map((c) => ({ k: c.k, v: c.type === 'date' ? new Date(c.v).toLocaleDateString('fa-IR') : c.v }));
    return custom.length ? { ...base, custom } : base;
  }, [data]);
  return { doc, company, template };
}

export function SharedDocView({ data, pdfUrl }: { data: PublicShare; pdfUrl?: string }) {
  const { doc, company, template } = useShared(data);
  const [printing, setPrinting] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1.15, Math.max(0.3, (el.clientWidth - 16) / (210 * 3.7795)))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const name = company?.legal_name || company?.name || '';
  return (
    <div dir="rtl" className="min-h-screen bg-[var(--bg-secondary)]">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 py-3">
        {company?.logo_url && <img src={company.logo_url} alt="" className="h-9 w-9 rounded object-contain" />}
        <div className="min-w-0">
          <div className="truncate font-semibold">{name}</div>
          <div className="text-xs text-[var(--text-tertiary)]">{doc.title} شماره {doc.number.toLocaleString('fa-IR')}</div>
          {data.expires_at && !Number.isNaN(Date.parse(data.expires_at)) && (
            <div className="text-xs text-[var(--text-tertiary)]">
              این لینک تا {new Date(data.expires_at).toLocaleString('fa-IR')} معتبر است.
            </div>
          )}
        </div>
        {pdfUrl && (
          <a href={pdfUrl} className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] px-3 text-sm font-medium hover:bg-[var(--interactive-hover)]">
            <Download size={15} /> دانلود PDF
          </a>
        )}
        <button type="button" onClick={() => setPrinting(true)}
          className={`${pdfUrl ? '' : 'ms-auto '}inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand-600,#1d4ed8)] px-3 text-sm font-medium text-white hover:opacity-90`}>
          <Printer size={15} /> چاپ
        </button>
      </header>
      <main ref={box} className="overflow-x-hidden p-2 sm:p-4">
        <div style={{ zoom: scale } as React.CSSProperties}>
          <DocumentPreview size="a4" company={company} doc={doc} template={template} />
        </div>
        <p className="mt-2 text-center text-[11px] text-[var(--text-tertiary)]">این سند از طریق ریکار — نرم‌افزار حسابداری ابری — برای شما ارسال شده است.</p>
      </main>
      {printing && <DocumentPrintSheets size="a4" company={company} doc={doc} template={template} onDone={() => setPrinting(false)} />}
    </div>
  );
}
