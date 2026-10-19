'use client';

/**
 * DocumentPrintSheets — چاپ اسناد فروشگاه (فاکتور، پیش‌فاکتور، برگشت) به روش چاپ سند حسابداری:
 * نسخه‌ی کاغذی جدا (فقط در چاپ دیده می‌شود)، صفحه‌بندی اندازه‌گیری‌شده با قاب ثابت هر صفحه، سرآمد
 * تکرارشونده و «صفحه x از y»، نقل جمع بین صفحه‌ها، و جمع‌ها/مبلغ به حروف/امضاها در صفحه‌ی آخر.
 * هر چاپ یک «کار» است: سوار می‌شود، اندازه می‌گیرد، پنجره‌ی چاپ را باز می‌کند و پس از چاپ برداشته می‌شود.
 * اندازه‌ها: A4، A5 (صفحه‌بندی‌شده) و فیش ۸ سانتی (یک برگ پیوسته).
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';
import { PrintSheet, PrintSheetPreview, SheetSignatures, type PrintSheetProps, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import type { TemplateConfig } from '@/features/printtemplates/types';
import { baseConfig, syncColumns } from '@/features/printtemplates/presets';
import { amountToPersianWords } from '@/lib/utils/amountToWords';
import { formatDate } from '@/lib/utils/format';

export type PrintSize = 'a4' | 'a5' | 'receipt';
export const PRINT_SIZES: { key: PrintSize; label: string }[] = [{ key: 'a4', label: 'A4' }, { key: 'a5', label: 'A5' }, { key: 'receipt', label: 'فیش ۸ سانتی' }];

export type PrintCompany = { name: string; legal_name?: string | null; national_id?: string | null; tax_id?: string | null; logo_url?: string | null };
export type PrintParty = { role: string; name: string; code: string; idLabel: string; nationalId?: string; economicCode?: string; phone?: string; postalCode?: string; address?: string };
export type PrintColumn<T> = { header: string; width: number; align?: 'center' | 'left' | 'right'; render: (row: T, index: number) => ReactNode; carry?: boolean; wrap?: boolean;
  /** جمع ستون زیر خودش و انتقال بین صفحه‌ها */
  sum?: (row: T) => number };
export type PrintReceiptLine = { name: string; qtyText: string; price: number; amount: number; discount: number };

export type PrintDoc<T> = {
  title: string;
  number: number;
  date: string;
  meta: { k: string; v: string }[];
  party: PrintParty;
  columns: PrintColumn<T>[];
  rows: T[];
  rowText: (row: T) => string; // برای اندازه‌گیری دوباره‌ی ردیف‌های بلند
  rowAmount: (row: T) => number; // ستون مبلغ (نقل بین صفحه‌ها)
  receiptLines: PrintReceiptLine[];
  totals: { k: string; v: string; strong?: boolean }[];
  finalAmount: number;
  description?: string;
  thanks?: string;
  /** فیلدهای اختصاصی سند (عنوان، مقدار) */
  custom?: { k: string; v: string }[];
  /** فقط فاکتور فروش: مانده‌ی حساب طرف حساب پیش و پس از این فاکتور (مثبت = بدهکار) */
  balance?: { prev: number; after: number } | null;
};

const fa = (n: number | string, frac = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: frac });
const MM = 3.7795; // px در هر میلی‌متر

// ظرفیت بدنه‌ی هر صفحه (px): ارتفاع کاغذ − حاشیه − سرآمد − بلوک‌های بالا/پایین
const CAPACITY = {
  a4: { width: 186, first: 690, middle: 860, last: 520 },
  a5: { width: 134, first: 420, middle: 575, last: 300 },
};

type DocProps<T> = { size: PrintSize; company: PrintCompany | null; doc: PrintDoc<T>; template?: TemplateConfig | null; onDone: () => void };

/** فیش ۸ سانتی: چاپ پیوسته‌ی قبلی؛ A4/A5: قالب واحد چاپ (PrintSheet) */
export function DocumentPrintSheets<T>(props: DocProps<T>) {
  return props.size === 'receipt' ? <ReceiptPrint {...props} /> : <DocumentSheet {...props} />;
}

/** A4/A5 روی قالب واحد — فرم رسمی صورتحساب. ظاهر و بلوک‌ها از قالب چاپ (بدون قالب: پیکربندی پایه = همان ظاهر رسمی)؛
 *  صفحه‌بندی، انتقال جمع‌ها و جای بلوک‌ها همیشه با موتور چاپ. چاپ واقعی و پیش‌نمایش قالب‌ساز از همین سازنده. */
export function sheetProps<T>(size: PrintSize, company: PrintCompany | null, doc: PrintDoc<T>, template?: TemplateConfig | null): Omit<PrintSheetProps<T>, 'onDone'> {
  const tpl = template ?? baseConfig();
  const companyName = company?.legal_name || company?.name || '';
  const base: SheetColumn<T>[] = doc.columns.map((c, i) => ({
    key: `c${i}`, header: c.header, width: c.width,
    align: c.align === 'center' ? 'center' : c.align === 'left' ? 'num' : 'start',
    wrap: c.wrap ?? false,
    render: (r, idx) => c.render(r, idx),
    ...(c.sum ? { carry: 'sum' as const, value: c.sum, carryRender: (v: number) => (v ? fa(v) : '') } : c.carry ? { carry: 'sum' as const, value: (r: T) => doc.rowAmount(r), carryRender: (v: number) => (v ? fa(v) : '') } : {}),
  }));
  // ستون‌ها به ترتیب، برچسب، پهنا و نمایش قالب
  const columns: SheetColumn<T>[] = syncColumns(tpl, doc.columns)
    .filter((c) => c.visible)
    .map((c) => {
      const b = base.find((x) => x.header === c.key)!;
      return { ...b, header: c.label || b.header, width: c.width > 0 ? c.width : b.width };
    })
    .filter(Boolean);
  const P = doc.party;
  const F = tpl.parties.fields;
  const partyIsSeller = P.role === 'فروشنده';
  const dash = (v?: string | null) => (v ? <span dir="ltr">{v}</span> : '—');
  const companyBox = (role: string) => (
    <div className="ps-party">
      <div className="ps-party-h">مشخصات {role}</div>
      <div className="ps-party-b">
        <div className="ps-wide"><b>نام:</b>{companyName}</div>
        {F.nationalId && <div><b>شناسه‌ی ملی:</b>{dash(company?.national_id)}</div>}
        {F.economicCode && <div><b>کد اقتصادی:</b>{dash(company?.tax_id)}</div>}
      </div>
    </div>
  );
  const partyBox = (
    <div className="ps-party">
      <div className="ps-party-h">مشخصات {P.role}</div>
      <div className="ps-party-b">
        <div className="ps-wide"><b>نام:</b>{P.name}{F.code && <span style={{ color: '#555' }}> ({P.code})</span>}</div>
        {F.nationalId && <div><b>{P.idLabel}:</b>{dash(P.nationalId)}</div>}
        {F.economicCode && <div><b>کد اقتصادی:</b>{dash(P.economicCode)}</div>}
        {F.phone && <div><b>تلفن:</b>{dash(P.phone)}</div>}
        {F.postalCode && <div><b>کد پستی:</b>{dash(P.postalCode)}</div>}
        {F.address && P.address && <div className="ps-wide"><b>نشانی:</b>{P.address}</div>}
      </div>
    </div>
  );
  const parties = tpl.parties.visible ? (
    <div className="ps-parties" style={tpl.parties.layout === 'stack' ? { gridTemplateColumns: '1fr' } : undefined}>
      {partyIsSeller ? <>{partyBox}{companyBox('خریدار')}</> : <>{companyBox('فروشنده')}{partyBox}</>}
    </div>
  ) : null;
  const customBox = doc.custom?.length && tpl.custom.position !== 'hidden' ? (
    <div className="ps-kv" style={{ ['--c' as string]: String(Math.min(4, doc.custom.length)), marginTop: '1.2mm' } as React.CSSProperties}>
      {doc.custom.map((c) => <div key={c.k}><b>{c.k}:</b>{c.v}</div>)}
    </div>
  ) : null;
  const topText = tpl.topText.visible && tpl.topText.text.trim() ? <div className="ps-box" style={{ whiteSpace: 'pre-line' }}>{tpl.topText.text}</div> : null;
  const bal = (v: number) => (v === 0 ? '۰' : `${fa(Math.abs(v))} ${v > 0 ? 'بدهکار' : 'بستانکار'}`);
  const blockEl = (id: string, text?: string) => {
    switch (id) {
      case 'words': return <div className="ps-box"><b>مبلغ نهایی به حروف:</b> {amountToPersianWords(doc.finalAmount)}</div>;
      case 'meta': return doc.meta.length > 0 ? <div className="ps-box">{doc.meta.map((m, i) => <span key={m.k}>{i > 0 && ' — '}<b>{m.k}:</b> {m.v}</span>)}</div> : null;
      case 'description': return doc.description ? <div className="ps-box"><b>توضیحات:</b> {doc.description}</div> : null;
      case 'balance': return doc.balance ? <div className="ps-box"><b>مانده‌ی حساب شما:</b> پیش از این فاکتور {bal(doc.balance.prev)} — پس از این فاکتور <b>{bal(doc.balance.after)}</b></div> : null;
      case 'bank': return text?.trim() ? <div className="ps-box" style={{ whiteSpace: 'pre-line' }}><b>اطلاعات حساب بانکی:</b> {text}</div> : null;
      case 'terms': return text?.trim() ? <div className="ps-box" style={{ whiteSpace: 'pre-line' }}><b>شرایط و مقررات:</b> {text}</div> : null;
      case 'thanks': { const t = text?.trim() || doc.thanks; return t ? <div style={{ marginTop: '2mm', textAlign: 'center', color: '#333', whiteSpace: 'pre-line' }}>{t}</div> : null; }
    }
    return null;
  };
  const totals = tpl.totals.visible ? doc.totals.filter((t) => !tpl.totals.hidden.includes(t.k)) : [];
  const labels = tpl.signatures.labels.length ? tpl.signatures.labels : ['مهر و امضای فروشنده', 'مهر و امضای خریدار'];
  const after = (
    <>
      <div className="ps-sum" style={totals.length === 0 ? { gridTemplateColumns: '1fr' } : undefined}>
        <div>{tpl.custom.position === 'bottom' && customBox}{tpl.bottom.filter((b) => b.visible).map((b) => <div key={b.id}>{blockEl(b.id, b.text)}</div>)}</div>
        {totals.length > 0 && (
          <table className="ps-table"><tbody>
            {totals.map((t) => (
              <tr key={t.k} className={t.strong ? 'ps-total' : ''}><td className="ps-start ps-wrap">{t.k}</td><td className="ps-num">{t.v}</td></tr>
            ))}
          </tbody></table>
        )}
      </div>
      {tpl.signatures.visible && (
        <div style={{ position: 'relative' }}>
          <SheetSignatures labels={labels} />
          {(tpl.signatures.stamp || tpl.signatures.signature) && (
            <div style={{ position: 'absolute', top: '1mm', right: `${100 / labels.length / 2}%`, transform: 'translateX(50%)', display: 'flex', gap: '2mm', pointerEvents: 'none' }}>
              {tpl.signatures.stamp && <img src={tpl.signatures.stamp} alt="" style={{ height: '18mm', opacity: 0.9 }} />}
              {tpl.signatures.signature && <img src={tpl.signatures.signature} alt="" style={{ height: '14mm' }} />}
            </div>
          )}
        </div>
      )}
    </>
  );
  return {
    title: tpl.header.title.trim() || doc.title, paper: size === 'a5' ? 'a5' : 'a4', columns, rows: doc.rows,
    totalLabel: tpl.items.totalRow ? 'جمع' : false, fillRows: tpl.items.fillRows, afterAtBottom: true, hideCarryRows: !tpl.items.carry,
    company: company ? { name: tpl.header.showCompanyName ? companyName : '', logo: tpl.header.showLogo ? company.logo_url : null } : undefined,
    meta: [<>شماره: <b>{fa(doc.number)}</b></>, <>تاریخ: <b>{formatDate(doc.date)}</b></>, ''],
    info: parties || topText || (customBox && tpl.custom.position === 'top') ? <>{parties}{tpl.custom.position === 'top' && customBox}{topText}</> : undefined,
    after, theme: tpl.theme, footerNote: tpl.footerNote.trim() || undefined,
  };
}

function DocumentSheet<T>({ size, company, doc, template, onDone }: DocProps<T>) {
  return <PrintSheet<T> {...sheetProps(size, company, doc, template)} onDone={onDone} />;
}

/** پیش‌نمایش زنده‌ی قالب‌ساز: A4/A5 با همان صفحه‌بندی چاپ؛ فیش با همان بدنه‌ی فیش */
export function DocumentPreview<T>({ size, company, doc, template }: Omit<DocProps<T>, 'onDone'>) {
  if (size === 'receipt') {
    return (
      <div className="rcp-preview" dir="rtl">
        <style>{`.rcp-preview { display: flex; justify-content: center; } .rcp-preview .dps-receipt { background: #fff; padding: 3mm; box-shadow: 0 1px 8px rgba(15,23,42,.18);
          font-family: Vazirmatn, Tahoma, Arial, sans-serif; font-size: 9px; line-height: 1.5; color: #111827; } ${RECEIPT_RULES}`}</style>
        <ReceiptBody company={company} doc={doc} template={template} printedAt="(زمان چاپ)" />
      </div>
    );
  }
  // صفحه‌بندی دوباره با تغییر قالب، کاغذ یا خود سند (تعداد ردیف‌ها، شماره، عنوان)
  const key = `${JSON.stringify(template ?? null)}|${size}|${doc.rows.length}|${doc.number}|${doc.title}`;
  return <PrintSheetPreview<T> key={key} {...sheetProps(size, company, doc, template)} />;
}

/** فیش ۸ سانتی در قاب (iframe) جدا: فقط خود فیش، کاغذ دقیقاً ۸۰ میلی‌متر عرض و به طول محتوای فیش (اندازه‌گیری در همان قاب)؛
 *  محتوای برنامه در چاپ جا نمی‌گیرد و قاعده‌ی سراسری A4 اثری ندارد. فونت‌های سایت به قاب کپی می‌شوند. */
const RECEIPT_WIDTH_MM = 80;
const RECEIPT_MARGIN_MM = { v: 2, h: 3 };
async function printReceiptFrame(root: HTMLElement, css: string, onDone: () => void) {
  const frame = document.createElement('iframe');
  frame.setAttribute('data-receipt-print', '');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${RECEIPT_WIDTH_MM}mm;height:10px;border:0;visibility:hidden`;
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  const fonts = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => n.outerHTML).join('');
  doc.open();
  doc.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8">${fonts}<style>${css.replace(/@media print/g, '@media all')}
    html, body { margin: 0; padding: 0; background: #fff; } .dps-root { position: static !important; }</style></head><body>${root.outerHTML}</body></html>`);
  doc.close();
  try { await doc.fonts.ready; } catch { /* */ }
  const receipt = doc.querySelector<HTMLElement>('.dps-receipt');
  const heightMm = receipt ? Math.ceil((receipt.getBoundingClientRect().height * 25.4) / 96) + RECEIPT_MARGIN_MM.v * 2 + 2 : 200;
  const page = doc.createElement('style');
  page.textContent = `@page { size: ${RECEIPT_WIDTH_MM}mm ${Math.max(40, heightMm)}mm; margin: ${RECEIPT_MARGIN_MM.v}mm ${RECEIPT_MARGIN_MM.h}mm; }`;
  doc.body.appendChild(page);
  const win = frame.contentWindow!;
  win.focus();
  win.print(); // تا بسته شدن پنجره‌ی چاپ مسدود است؛ پس از آن قاب برداشته می‌شود
  window.setTimeout(() => frame.remove(), 500);
  onDone();
}

/** سبک فیش ۸ سانتی (مشترک چاپ و پیش‌نمایش) */
const RECEIPT_RULES = `
      .dps-receipt { width: 74mm; }
      .dps-receipt .center { text-align: center; } .dps-receipt .dash { border-top: 1px dashed #111827; margin: 4px 0; }
      .dps-receipt .row { display: flex; justify-content: space-between; gap: 6px; font-feature-settings: "tnum"; }
      .dps-receipt .strong { font-weight: 800; font-size: 1.15em; }`;

/** بدنه‌ی فیش ۸ سانتی بر پایه‌ی تنظیمات فیش قالب */
function ReceiptBody<T>({ company, doc, template, printedAt }: { company: PrintCompany | null; doc: PrintDoc<T>; template?: TemplateConfig | null; printedAt: string }) {
  const R = (template ?? baseConfig()).receipt;
  const companyName = company?.legal_name || company?.name || '';
  const title = template?.header.title.trim() || doc.title;
  return (
    <div className="dps-receipt">
      <div className="center">
        {R.showLogo && company?.logo_url && <img src={company.logo_url} alt="" style={{ height: '12mm', objectFit: 'contain', margin: '0 auto' }} />}
        <div style={{ fontWeight: 800, fontSize: '1.2em' }}>{companyName}</div>
        {R.headerText.trim() && <div style={{ whiteSpace: 'pre-line' }}>{R.headerText}</div>}
        <div>{title}</div>
      </div>
      <div className="dash" />
      <div className="row"><span>شماره: {fa(doc.number)}</span><span>{formatDate(doc.date)}</span></div>
      {R.showParty && <div>{doc.party.role}: {doc.party.name} ({doc.party.code})</div>}
      {(template?.custom.position ?? 'top') !== 'hidden' && doc.custom?.map((c) => <div key={c.k}>{c.k}: {c.v}</div>)}
      <div className="dash" />
      {doc.receiptLines.map((l, i) => (
        <div key={i} style={{ padding: '2px 0' }}>
          <div style={{ fontWeight: 600 }}>{l.name}</div>
          <div className="row"><span>{l.qtyText} × {fa(l.price)}</span><span>{fa(l.amount)}</span></div>
          {R.showDiscount && l.discount > 0 && <div style={{ fontSize: '.9em' }}>تخفیف: {fa(l.discount)}</div>}
        </div>
      ))}
      <div className="dash" />
      {doc.totals.filter((t) => !(template?.totals.hidden ?? []).includes(t.k)).map((t) => <div key={t.k} className={`row ${t.strong ? 'strong' : ''}`}><span>{t.k}</span><span>{t.v}</span></div>)}
      <div className="dash" />
      {R.showWords && <div style={{ fontSize: '.9em' }}>{amountToPersianWords(doc.finalAmount)}</div>}
      {doc.description && <div style={{ fontSize: '.9em' }}>{doc.description}</div>}
      {(R.footerText.trim() || doc.thanks) && <div className="center" style={{ marginTop: 4, whiteSpace: 'pre-line' }}>{R.footerText.trim() || doc.thanks}</div>}
      <div className="center" style={{ fontSize: '.85em', marginTop: 4 }}>چاپ: {printedAt}</div>
    </div>
  );
}

function ReceiptPrint<T>({ size, company, doc, template, onDone }: DocProps<T>) {
  const [printedAt] = useState(() => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'short', timeStyle: 'short' }).format(new Date()));
  const paged = size !== 'receipt';
  const cap = CAPACITY[size === 'a5' ? 'a5' : 'a4'];
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(doc.rows.length, {
    firstBodyHeight: cap.first, middleBodyHeight: cap.middle, lastBodyHeight: cap.last, carryRowHeight: 26, footerRowsHeight: 30,
    rowTexts: doc.rows.map(doc.rowText),
  });
  const done = useRef(false);
  const cssRef = useRef('');
  useEffect(() => { // پس از آماده شدن صفحه‌بندی: یک بار پنجره‌ی چاپ، سپس برداشتن کار
    if (done.current || (paged && !ready)) return;
    done.current = true;
    // فیش ۸ سانتی: چاپ در قاب جدا با کاغذ دقیقاً ۸۰ میلی‌متر عرض (فیش‌پرینتر رول پیوسته؛ نه A4)
    if (!paged) {
      const root = document.querySelector<HTMLElement>('.dps-root');
      window.setTimeout(() => { if (root) void printReceiptFrame(root, cssRef.current, onDone); else onDone(); }, 80);
      return;
    }
    const after = () => { window.removeEventListener('afterprint', after); onDone(); };
    window.addEventListener('afterprint', after);
    window.setTimeout(() => window.print(), 80);
  }, [ready, paged, onDone]);

  const companyName = company?.legal_name || company?.name || '';
  const ids = [company?.national_id && `شناسه ملی: ${company.national_id}`, company?.tax_id && `کد اقتصادی: ${company.tax_id}`].filter(Boolean).join(' · ');
  const page = size === 'a5' ? { w: 148, h: 210, pad: '9mm 8mm 8mm', font: 10 } : { w: 210, h: 297, pad: '12mm 12mm 10mm', font: 12 };
  const colgroup = (
    <colgroup>{doc.columns.map((c, i) => <col key={i} style={{ width: `${c.width}%` }} />)}</colgroup>
  );

  // نقل جمع ستون مبلغ بین صفحه‌ها
  let running = 0;
  const pages = (paged && ready ? ranges : []).map((r) => {
    const carryIn = running;
    for (let i = r.start; i < r.end; i++) running += doc.rowAmount(doc.rows[i]);
    return { ...r, carryIn, carryOut: running };
  });

  const head = (pageNo: number) => (
    <div className="dps-head">
      <div className="dps-brand">
        {company?.logo_url ? <img src={company.logo_url} alt="" className="dps-logo-img" /> : <div className="dps-logo">{companyName.slice(0, 1)}</div>}
        <div>
          <div className="dps-brand-name">{companyName}</div>
          {ids && <div className="dps-brand-sub">{ids}</div>}
        </div>
      </div>
      <div className="dps-title">
        <h1>{doc.title}</h1>
        {pages.length > 1 && <span className="dps-page-of">صفحه {fa(pageNo)} از {fa(pages.length)}</span>}
      </div>
      <div className="dps-corner">
        <div>شماره: <b>{fa(doc.number)}</b></div>
        <div>تاریخ: <b>{formatDate(doc.date)}</b></div>
        {doc.meta.slice(0, 1).map((m) => <div key={m.k}>{m.k}: <b>{m.v}</b></div>)}
      </div>
    </div>
  );

  const partyBox = (
    <div className="dps-party">
      <div className="dps-party-title">مشخصات {doc.party.role}</div>
      <div>نام: <b>{doc.party.name}</b></div>
      <div>کد: <b>{doc.party.code}</b></div>
      <div>{doc.party.idLabel}: <span dir="ltr">{doc.party.nationalId || '—'}</span></div>
      <div>کد اقتصادی: <span dir="ltr">{doc.party.economicCode || '—'}</span></div>
      <div>تلفن: <span dir="ltr">{doc.party.phone || '—'}</span></div>
      <div>کد پستی: <span dir="ltr">{doc.party.postalCode || '—'}</span></div>
      {doc.party.address && <div className="dps-span">نشانی: {doc.party.address}</div>}
      {doc.meta.slice(1).map((m) => <div key={m.k}>{m.k}: <b>{m.v}</b></div>)}
    </div>
  );

  const css = `
    .dps-root { display: none; }
    @media print {
      @page { size: ${size === 'receipt' ? '80mm 297mm' : size === 'a5' ? 'A5' : 'A4'}; margin: ${size === 'receipt' ? '2mm 3mm' : '0'};
              @bottom-center { content: none } @bottom-left { content: none } @top-center { content: none } }
      body * { visibility: hidden !important; }
      .dps-root, .dps-root * { visibility: visible !important; }
      body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .dps-root { display: block !important; position: absolute; inset: 0; background: #fff; color: #111827; direction: rtl;
                  font-family: Vazirmatn, Tahoma, Arial, sans-serif; font-size: ${size === 'receipt' ? 9 : page.font}px; line-height: 1.5; }
      .dps-sheet { width: ${page.w}mm; height: ${page.h}mm; padding: ${page.pad}; box-sizing: border-box; overflow: hidden;
                   display: grid; grid-template-rows: auto auto 1fr auto auto; page-break-after: always; break-after: page; }
      .dps-sheet:last-child { page-break-after: auto; break-after: auto; }
      .dps-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; padding-bottom: 8px; border-bottom: 2px solid #111827; }
      .dps-brand { display: flex; align-items: center; gap: 10px; }
      .dps-logo, .dps-logo-img { width: 14mm; height: 14mm; border-radius: 8px; object-fit: contain; }
      .dps-logo { background: #111827; color: #fff; display: grid; place-items: center; font-size: 20px; font-weight: 900; }
      .dps-brand-name { font-size: 1.35em; font-weight: 800; }
      .dps-brand-sub { font-size: .85em; margin-top: 2px; }
      .dps-title { text-align: center; } .dps-title h1 { margin: 0; font-size: 1.6em; font-weight: 800; }
      .dps-page-of { display: block; font-size: .85em; color: #6b7280; margin-top: 2px; }
      .dps-corner { justify-self: end; text-align: left; line-height: 1.7; }
      .dps-party { margin-top: 8px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px 12px; border: 1px solid #111827; border-radius: 6px; padding: 6px 10px; }
      .dps-party-title { grid-column: 1 / -1; font-weight: 800; }
      .dps-span { grid-column: 1 / -1; }
      .dps-body { padding-top: 8px; min-height: 0; overflow: hidden; }
      .dps-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      .dps-table th, .dps-table td { border: 1px solid #111827; padding: 3px 5px; vertical-align: top; overflow-wrap: anywhere; }
      .dps-table th { background: #f3f4f6; font-weight: 700; text-align: center; }
      .dps-carry td { background: #f9fafb; font-weight: 700; }
      .dps-c { text-align: center; } .dps-l { text-align: left; font-feature-settings: "tnum"; }
      .dps-bottom { display: flex; gap: 12px; align-items: flex-start; padding-top: 8px; }
      .dps-bottom-text { flex: 1; display: grid; gap: 6px; }
      .dps-words { border: 1px solid #111827; border-radius: 6px; padding: 5px 8px; }
      .dps-totals { width: 42%; border-collapse: collapse; }
      .dps-totals td { border: 1px solid #111827; padding: 3px 6px; }
      .dps-totals .strong td { font-weight: 800; background: #f3f4f6; }
      .dps-sign { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding-top: 18mm; text-align: center; }
      .dps-sign div { border-top: 1px solid #111827; padding-top: 3px; }
      .dps-foot { padding-top: 4px; font-size: .8em; color: #6b7280; display: flex; justify-content: space-between; }
      ${RECEIPT_RULES}
    }`;
  cssRef.current = css;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {/* اندازه‌گیری ارتفاع واقعی ردیف‌ها با همان عرض و قلم چاپ */}
      {paged && (
        <table aria-hidden="true" style={{ position: 'fixed', top: 0, left: '-99999px', width: `${cap.width}mm`, borderCollapse: 'collapse', tableLayout: 'fixed',
          fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: `${page.font}px`, lineHeight: 1.5, pointerEvents: 'none', zIndex: -1 }}>
          {colgroup}
          <tbody ref={measureRef}>
            {doc.rows.map((r, i) => (
              <tr key={i} data-measure-row>
                {doc.columns.map((c, j) => <td key={j} style={{ border: '1px solid #000', padding: '3px 5px', overflowWrap: 'anywhere' }}>{c.render(r, i)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="dps-root" aria-hidden="true">
        {size === 'receipt' ? (
          <ReceiptBody company={company} doc={doc} template={template} printedAt={printedAt} />
        ) : pages.map((p, pi) => (
          <div className="dps-sheet" key={p.start}>
            {head(pi + 1)}
            <div>{p.isFirst && partyBox}</div>
            <div className="dps-body">
              <table className="dps-table">
                {colgroup}
                <thead><tr>{doc.columns.map((c) => <th key={c.header}>{c.header}</th>)}</tr></thead>
                <tbody>
                  {!p.isFirst && (
                    <tr className="dps-carry"><td colSpan={doc.columns.length - 2}>نقل از صفحه‌ی قبل</td><td className="dps-l">{fa(p.carryIn)}</td><td /></tr>
                  )}
                  {doc.rows.slice(p.start, p.end).map((r, i) => (
                    <tr key={p.start + i}>
                      {doc.columns.map((c, j) => <td key={j} className={c.align === 'center' ? 'dps-c' : c.align === 'left' ? 'dps-l' : ''}>{c.render(r, p.start + i)}</td>)}
                    </tr>
                  ))}
                  {!p.isLast && (
                    <tr className="dps-carry"><td colSpan={doc.columns.length - 2}>جمع تا این صفحه — نقل به صفحه‌ی بعد</td><td className="dps-l">{fa(p.carryOut)}</td><td /></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div>
              {p.isLast && (
                <>
                  <div className="dps-bottom">
                    <div className="dps-bottom-text">
                      {doc.description && <div><b>توضیحات:</b> {doc.description}</div>}
                      <div className="dps-words"><b>مبلغ نهایی به حروف:</b> {amountToPersianWords(doc.finalAmount)}</div>
                    </div>
                    <table className="dps-totals"><tbody>
                      {doc.totals.map((t) => <tr key={t.k} className={t.strong ? 'strong' : ''}><td>{t.k}</td><td className="dps-l">{t.v}</td></tr>)}
                    </tbody></table>
                  </div>
                  <div className="dps-sign"><div>مهر و امضای فروشنده</div><div>مهر و امضای خریدار</div></div>
                </>
              )}
            </div>
            <div className="dps-foot"><span>تاریخ و ساعت چاپ: {printedAt}</span>{pages.length > 1 && <span>صفحه {fa(pi + 1)} از {fa(pages.length)}</span>}</div>
          </div>
        ))}
      </div>
    </>
  );
}

/** نمایش مبلغ مانده: بدهکار ساده، بستانکار در پرانتز */
export const balanceText = (n: number) => (n > 0 ? `${fa(n)} بدهکار` : n < 0 ? `(${fa(-n)}) بستانکار` : fa(0));
export const faNum = fa;
export const mmToPx = (mm: number) => mm * MM;
