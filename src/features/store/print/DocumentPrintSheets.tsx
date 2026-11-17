'use client';

/**
 * DocumentPrintSheets — چاپ اسناد فروشگاه (فاکتور، پیش‌فاکتور، برگشت) به روش چاپ سند حسابداری:
 * نسخه‌ی کاغذی جدا (فقط در چاپ دیده می‌شود)، صفحه‌بندی اندازه‌گیری‌شده با قاب ثابت هر صفحه، سرآمد
 * تکرارشونده و «صفحه x از y»، نقل جمع بین صفحه‌ها، و جمع‌ها/مبلغ به حروف/امضاها در صفحه‌ی آخر.
 * هر چاپ یک «کار» است: سوار می‌شود، اندازه می‌گیرد، پنجره‌ی چاپ را باز می‌کند و پس از چاپ برداشته می‌شود.
 * اندازه‌ها: A4، A5 (صفحه‌بندی‌شده) و فیش ۸ سانتی (یک برگ پیوسته).
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PrintSheet, PrintSheetPreview, SheetSignatures, type PrintSheetProps, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import type { TemplateConfig, VariantAttributeValue } from '@/features/printtemplates/types';
import { baseConfig, syncColumns, isTotalHidden, isVariantColumnKey } from '@/features/printtemplates/presets';
import { amountToPersianWords } from '@/lib/utils/amountToWords';
import { formatDate } from '@/lib/utils/format';
import { waitForPrintAssets } from '@/lib/print/assets';

export type PrintSize = 'a4' | 'a5' | 'receipt';
export const PRINT_SIZES: { key: PrintSize; label: string }[] = [{ key: 'a4', label: 'A4' }, { key: 'a5', label: 'A5' }, { key: 'receipt', label: 'فیش ۸ سانتی' }];

export type PrintCompany = { name: string; legal_name?: string | null; national_id?: string | null; tax_id?: string | null; logo_url?: string | null };
export type PrintParty = { role: string; name: string; code: string; idLabel: string; nationalId?: string; economicCode?: string; phone?: string; postalCode?: string; address?: string };
export type PrintColumn<T> = { key?: string; header: string; width: number; align?: 'center' | 'left' | 'right'; render: (row: T, index: number) => ReactNode; carry?: boolean; wrap?: boolean;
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
  variantAttributes?: (row: T) => VariantAttributeValue[];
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

type DocProps<T> = { size: PrintSize; company: PrintCompany | null; doc: PrintDoc<T>; template?: TemplateConfig | null; onDone: () => void };

/** فیش ۸ سانتی: چاپ پیوسته‌ی قبلی؛ A4/A5: قالب واحد چاپ (PrintSheet) */
export function DocumentPrintSheets<T>(props: DocProps<T>) {
  return props.size === 'receipt' ? <ReceiptPrint {...props} /> : <DocumentSheet {...props} />;
}

/** A4/A5 روی قالب واحد — فرم رسمی صورتحساب. ظاهر و بلوک‌ها از قالب چاپ (بدون قالب: پیکربندی پایه = همان ظاهر رسمی)؛
 *  صفحه‌بندی، انتقال جمع‌ها و جای بلوک‌ها همیشه با موتور چاپ. چاپ واقعی و پیش‌نمایش قالب‌ساز از همین سازنده. */
export function sheetProps<T>(size: PrintSize, company: PrintCompany | null, doc: PrintDoc<T>, template?: TemplateConfig | null): Omit<PrintSheetProps<T>, 'onDone'> {
  const tpl = template ?? baseConfig();
  const taxOfficial = tpl.theme.variant === 'tax-official';
  const companyName = company?.legal_name || company?.name || '';
  const docColumns: PrintColumn<T>[] = [...doc.columns];
  for (const c of tpl.items.columns) {
    if (!isVariantColumnKey(c.key) || docColumns.some((d) => d.key === c.key)) continue;
    const attributeId = c.key.slice('variant:'.length);
    docColumns.push({ key: c.key, header: c.label, width: c.width, wrap: true, align: 'center',
      render: (row) => doc.variantAttributes?.(row).find((a) => a.attribute_id === attributeId)?.value ?? '' });
  }
  const base: SheetColumn<T>[] = docColumns.map((c, i) => ({
    key: c.key ?? `c${i}`, header: c.header, width: c.width,
    align: c.align === 'center' ? 'center' : c.align === 'left' ? 'num' : 'start',
    wrap: c.wrap ?? false,
    render: (r, idx) => c.render(r, idx),
    ...(c.sum ? { carry: 'sum' as const, value: c.sum, carryRender: (v: number) => (v ? fa(v) : '') } : c.carry ? { carry: 'sum' as const, value: (r: T) => doc.rowAmount(r), carryRender: (v: number) => (v ? fa(v) : '') } : {}),
  }));
  // ستون‌ها به ترتیب، برچسب، پهنا و نمایش قالب
  const columns: SheetColumn<T>[] = syncColumns(tpl, docColumns)
    .filter((c) => c.visible && !(size === 'a5' && (c.key === 'discount' || c.key === 'vat')))
    .map((c) => {
      const b = base[docColumns.findIndex((x) => (x.key ?? x.header) === c.key)];
      const configuredWidth = c.width > 0 ? c.width : b.width;
      const width = size === 'a4' && c.key === 'gross' ? Math.max(configuredWidth, 14) : configuredWidth;
      return { ...b, header: c.label || b.header, width };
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
        <div className="ps-wide ps-party-name"><b>نام:</b>{companyName}</div>
        {F.nationalId && <div><b>شناسه‌ی ملی:</b>{dash(company?.national_id)}</div>}
        {F.economicCode && <div><b>کد اقتصادی:</b>{dash(company?.tax_id)}</div>}
      </div>
    </div>
  );
  const partyBox = (
    <div className="ps-party">
      <div className="ps-party-h">مشخصات {P.role}</div>
      <div className="ps-party-b">
        <div className="ps-wide ps-party-name"><b>نام:</b>{P.name}{F.code && <span style={{ color: '#555' }}> ({P.code})</span>}</div>
        {F.nationalId && <div><b>{P.idLabel}:</b>{dash(P.nationalId)}</div>}
        {F.economicCode && <div><b>کد اقتصادی:</b>{dash(P.economicCode)}</div>}
        {F.phone && <div><b>تلفن:</b>{dash(P.phone)}</div>}
        {F.postalCode && <div><b>کد پستی:</b>{dash(P.postalCode)}</div>}
        {F.address && P.address && <div className="ps-wide ps-party-address"><b>نشانی:</b>{P.address}</div>}
      </div>
    </div>
  );
  const buyerBox = partyIsSeller ? companyBox('خریدار') : partyBox;
  const sellerBox = partyIsSeller ? partyBox : companyBox('فروشنده');
  const visiblePartyCount = Number(tpl.parties.showBuyer) + Number(tpl.parties.showSeller);
  const partyGridColumns = taxOfficial ? 'minmax(0, 1fr)' : size === 'a4'
    ? (visiblePartyCount === 2 ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)')
    : (tpl.parties.layout === 'stack' || visiblePartyCount === 1 ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))');
  const parties = tpl.parties.visible && visiblePartyCount > 0 ? (
    <div className={`ps-parties${visiblePartyCount === 1 ? ' ps-parties-single' : ''}`} style={{ width: '100%', gridTemplateColumns: partyGridColumns }}>
      {tpl.parties.showBuyer && buyerBox}
      {tpl.parties.showSeller && sellerBox}
    </div>
  ) : null;
  const customBox = doc.custom?.length && tpl.custom.position !== 'hidden' ? (
    <div className="ps-kv" style={{ ['--c' as string]: String(Math.min(4, doc.custom.length)), marginTop: '1.2mm' } as React.CSSProperties}>
      {doc.custom.map((c) => <div key={c.k}><b>{c.k}:</b>{c.v}</div>)}
    </div>
  ) : null;
  const topText = tpl.topText.visible && tpl.topText.text.trim() ? <div className="ps-box" style={{ whiteSpace: 'pre-line' }}>{tpl.topText.text}</div> : null;
  const blockEl = (id: string, text?: string) => {
    switch (id) {
      case 'words': return <div className="ps-box"><b>مبلغ نهایی به حروف:</b> {amountToPersianWords(doc.finalAmount)}</div>;
      case 'meta': return doc.meta.length > 0 ? <div className="ps-box">{doc.meta.map((m, i) => <span key={m.k}>{i > 0 && ' — '}<b>{m.k}:</b> {m.v}</span>)}</div> : null;
      case 'description': return <div className="ps-box"><b>توضیحات فاکتور:</b>{doc.description ? ` ${doc.description}` : ''}</div>;
      case 'balance': return null;
      case 'bank': return text?.trim() ? <div className="ps-box" style={{ whiteSpace: 'pre-line' }}><b>اطلاعات حساب بانکی:</b> {text}</div> : null;
      case 'terms': return text?.trim() ? <div className="ps-box" style={{ whiteSpace: 'pre-line' }}><b>شرایط و مقررات:</b> {text}</div> : null;
      case 'thanks': { const t = text?.trim(); return t ? <div style={{ marginTop: '2mm', textAlign: 'center', color: '#333', whiteSpace: 'pre-line' }}>{t}</div> : null; }
    }
    return null;
  };
  const totals = tpl.totals.visible ? doc.totals.filter((t) => !isTotalHidden(tpl.totals.hidden, t.k)).map((t) => (
    size === 'a4' && t.k === 'مالیات و عوارض ارزش افزوده' ? { ...t, k: 'مالیات و عوارض' } : t
  )) : [];
  const labels = tpl.signatures.labels.length ? tpl.signatures.labels : ['مهر و امضای خریدار', 'مهر و امضای فروشنده'];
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
    title: tpl.header.title.trim() || doc.title, paper: size === 'a5' ? 'a5' : 'a4', orientation: taxOfficial ? 'landscape' : 'portrait', columns, rows: doc.rows,
    totalLabel: tpl.items.totalRow ? 'جمع' : false, fillRows: tpl.items.fillRows, afterAtBottom: true, hideCarryRows: !tpl.items.carry,
    company: company ? { name: tpl.header.showCompanyName ? companyName : '', logo: tpl.header.showLogo ? company.logo_url : null } : undefined,
    meta: [<>شماره: <b>{fa(doc.number)}</b></>, '', <>تاریخ: <b>{formatDate(doc.date)}</b></>],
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
    html, body { margin: 0; padding: 0; background: #fff; } .dps-root { position: static !important; display: block !important; }</style></head><body>${root.outerHTML}</body></html>`);
  doc.close();
  await waitForPrintAssets(doc.body);
  const receipt = doc.querySelector<HTMLElement>('.dps-receipt');
  const heightMm = receipt ? Math.ceil((receipt.getBoundingClientRect().height * 25.4) / 96) + RECEIPT_MARGIN_MM.v * 2 + 2 : 200;
  const page = doc.createElement('style');
  page.textContent = `@page { size: ${RECEIPT_WIDTH_MM}mm ${Math.max(40, heightMm)}mm; margin: ${RECEIPT_MARGIN_MM.v}mm ${RECEIPT_MARGIN_MM.h}mm; }`;
  doc.body.appendChild(page);
  const win = frame.contentWindow!;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timeout);
    win.removeEventListener('afterprint', finish);
    window.removeEventListener('afterprint', finish);
    frame.remove();
    onDone();
  };
  // Some browsers return from print() before the dialog closes.
  const timeout = window.setTimeout(finish, 60000);
  win.addEventListener('afterprint', finish, { once: true });
  window.addEventListener('afterprint', finish, { once: true });
  try { win.focus(); win.print(); } catch { finish(); }
}

/** سبک فیش ۸ سانتی (مشترک چاپ و پیش‌نمایش) */
const RECEIPT_RULES = `
      .dps-receipt { width: 74mm; }
      .dps-receipt .center { text-align: center; } .dps-receipt .dash { border-top: 1px dashed #111827; margin: 4px 0; }
      .dps-receipt .row { display: flex; justify-content: space-between; gap: 6px; font-feature-settings: "tnum"; }
      .dps-receipt .strong { font-weight: 800; font-size: 1.15em; color: var(--rcp-accent, #111); background: var(--rcp-head-bg, #e8ebef); }`;

/** بدنه‌ی فیش ۸ سانتی بر پایه‌ی تنظیمات فیش قالب */
function ReceiptBody<T>({ company, doc, template, printedAt }: { company: PrintCompany | null; doc: PrintDoc<T>; template?: TemplateConfig | null; printedAt: string }) {
  const tpl = template ?? baseConfig();
  const R = tpl.receipt;
  const T = tpl.theme;
  const companyName = company?.legal_name || company?.name || '';
  const title = template?.header.title.trim() || doc.title;
  return (
    <div className="dps-receipt" style={{ fontSize: `${9 * T.fontScale}px`, ['--rcp-accent' as string]: T.accent, ['--rcp-head-bg' as string]: T.headBg }}>
      <div className="center">
        {R.showLogo && company?.logo_url && <img src={company.logo_url} alt="" style={{ height: '12mm', objectFit: 'contain', margin: '0 auto' }} />}
        {tpl.header.showCompanyName && <div style={{ fontWeight: 800, fontSize: '1.2em', color: T.accent }}>{companyName}</div>}
        {R.headerText.trim() && <div style={{ whiteSpace: 'pre-line' }}>{R.headerText}</div>}
        <div style={{ color: T.accent, background: T.headBg }}>{title}</div>
      </div>
      <div className="dash" />
      <div className="row"><span>شماره: {fa(doc.number)}</span><span>{formatDate(doc.date)}</span></div>
      {R.showParty && <div>{doc.party.role}: {doc.party.name} ({doc.party.code})</div>}
      {(template?.custom.position ?? 'top') !== 'hidden' && doc.custom?.map((c) => <div key={c.k}>{c.k}: {c.v}</div>)}
      <div className="dash" />
      {doc.receiptLines.map((l, i) => (
        <div key={i} style={{ padding: '2px', border: T.grid === 'full' ? `1px solid ${T.accent}` : undefined, borderBottom: T.grid === 'rows' ? `1px dashed ${T.accent}` : undefined, background: T.zebra && i % 2 ? T.headBg : undefined }}>
          <div style={{ fontWeight: 600 }}>{l.name}</div>
          <div className="row"><span>{l.qtyText} × {fa(l.price)}</span><span>{fa(l.amount)}</span></div>
          {R.showDiscount && l.discount > 0 && <div style={{ fontSize: '.9em' }}>تخفیف: {fa(l.discount)}</div>}
        </div>
      ))}
      <div className="dash" />
      {tpl.totals.visible && doc.totals.filter((t) => !isTotalHidden(tpl.totals.hidden, t.k)).map((t) => <div key={t.k} className={`row ${t.strong ? 'strong' : ''}`}><span>{t.k}</span><span>{t.v}</span></div>)}
      <div className="dash" />
      {R.showWords && <div style={{ fontSize: '.9em' }}>{amountToPersianWords(doc.finalAmount)}</div>}
      {doc.description && <div style={{ fontSize: '.9em' }}>{doc.description}</div>}
      {(R.footerText.trim() || doc.thanks) && <div className="center" style={{ marginTop: 4, whiteSpace: 'pre-line' }}>{R.footerText.trim() || doc.thanks}</div>}
      <div className="center" style={{ fontSize: '.85em', marginTop: 4 }}>چاپ: {printedAt}</div>
    </div>
  );
}

function ReceiptPrint<T>({ company, doc, template, onDone }: DocProps<T>) {
  const [printedAt] = useState(() => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'short', timeStyle: 'short' }).format(new Date()));
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !root.current) return;
    done.current = true;
    void printReceiptFrame(root.current, `
      .dps-root { display: block; background: white; color: #111827; direction: rtl;
        font-family: Vazirmatn, Tahoma, Arial, sans-serif; line-height: 1.5; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      ${RECEIPT_RULES}`, onDone);
  }, [onDone]);
  return <div ref={root} className="dps-root" aria-hidden="true" style={{ display: 'none' }}>
    <ReceiptBody company={company} doc={doc} template={template} printedAt={printedAt} />
  </div>;
}

/** نمایش مبلغ مانده: بدهکار ساده، بستانکار در پرانتز */
export const balanceText = (n: number) => (n > 0 ? `${fa(n)} بدهکار` : n < 0 ? `(${fa(-n)}) بستانکار` : fa(0));
export const faNum = fa;
export const mmToPx = (mm: number) => mm * MM;
