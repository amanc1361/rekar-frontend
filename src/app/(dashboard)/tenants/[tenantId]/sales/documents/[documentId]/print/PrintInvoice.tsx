'use client';

import { useEffect, useState, useMemo } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { amountToPersianWords, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { SALES_DOC_TYPE_LABELS } from '@/features/sales/helpers';
import type { SalesDocument, Customer, Product } from '@/types/api';
import { type InvoicePage, type InvoiceLineTotals, INVOICE_TOTALS_ZERO } from '@/lib/print/invoicePagination';
import { useMeasuredPagination, type MeasuredPageRange } from '@/lib/print/useMeasuredPagination';

type Props = {
  document: SalesDocument;
  customer: Customer | null;
  products: Product[];
  tenantName: string;
};

const DASH = '—';

function qtyDisplay(l: { quantity: string; unit_name?: string; unit_quantity?: string; conversion_factor?: string }): string {
  const factor = Number(l.conversion_factor ?? '1') || 1;
  if (l.unit_name && factor !== 1) {
    const uq = l.unit_quantity && Number(l.unit_quantity) > 0 ? l.unit_quantity : String((Number(l.quantity) || 0) / factor);
    return `${formatNumber(uq)} ${l.unit_name}`;
  }
  return formatNumber(l.quantity);
}

function unitPriceDisplay(l: { unit_price: string; unit_name?: string; conversion_factor?: string }): string {
  const factor = Number(l.conversion_factor ?? '1') || 1;
  if (l.unit_name && factor !== 1) {
    return formatNumber(Number(l.unit_price) * factor);
  }
  return formatNumber(l.unit_price);
}

// ارتفاع‌های قابل‌استفاده‌ی بدنه‌ی جدول در هر صفحه (px @96dpi، A4=1123px)
// A4 = 297mm ≈ 1123px. با کسر header/meta/جمع/امضا، فضای بدنه:
const FIRST_BODY_H = 560;  // صفحه اول: header کامل + بلوک طرف معامله
const MIDDLE_BODY_H = 880; // صفحات میانی: فقط header کوچک
const LAST_BODY_H = 470;   // صفحه آخر: جمع‌بندی + مبلغ به حروف + امضاها

export function PrintInvoice({ document, customer, products, tenantName }: Props) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const [printedAt, setPrintedAt] = useState('');

  const lines = document.lines;

  // صفحه‌بندی بر اساس اندازه‌گیری واقعی ارتفاع سطرها (بدون بریدگی)
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(lines.length, {
    firstBodyHeight: FIRST_BODY_H,
    middleBodyHeight: MIDDLE_BODY_H,
    lastBodyHeight: LAST_BODY_H,
    carryRowHeight: 32,
    footerRowsHeight: 64,
  });

  // ساخت صفحات با جمع‌های نقل/انتقال از روی محدوده‌های اندازه‌گیری‌شده
  const pages = useMemo(() => buildPages(lines, ranges), [lines, ranges]);
  const totalPages = pages.length;

  useEffect(() => {
    setPrintedAt(new Date().toLocaleDateString('fa-IR'));
    if (!ready) return;
    const timer = setTimeout(() => window.print(), 350);
    return () => clearTimeout(timer);
  }, [ready]);

  const balance = Number(document.total_amount) - Number(document.paid_amount);
  const docTypeLabel = SALES_DOC_TYPE_LABELS[document.document_type] || 'فاکتور';
  const tenantInitial = (tenantName || 'ر').charAt(0);

  return (
    <>
      <style>{`
        @media screen {
          .invoice-print-root { padding: 2rem; background: #f3f4f6; min-height: 100vh; }
          .invoice-page-sheet { background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,0.08); margin: 0 auto 1.5rem; }
        }

        @media print {
          body * { visibility: hidden !important; }
          .invoice-print-root, .invoice-print-root * { visibility: visible !important; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .invoice-print-root { position: absolute; inset: 0; background: #fff; padding: 0 !important; }
        }

        .invoice-print-root {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: #2451a8; --soft: #f7f9fc;
          direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: var(--ink);
        }

        .invoice-page-sheet {
          width: 210mm; height: 297mm; padding: 14mm 12mm 12mm;
          display: grid; grid-template-rows: auto auto 1fr auto auto;
          page-break-after: always; break-after: page;
          box-sizing: border-box; overflow: hidden;
        }
        .invoice-page-sheet:last-child { page-break-after: auto; break-after: auto; }

        .inv-head { grid-row: 1; }
        .inv-top-extras { grid-row: 2; }
        .inv-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 12px; }
        .inv-bottom-block { grid-row: 4; padding-top: 8px; }
        .inv-foot-wrap { grid-row: 5; }

        .inv-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
        .inv-brand { display: flex; align-items: center; gap: 10px; }
        .inv-logo { width: 42px; height: 42px; border-radius: 10px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 20px; font-weight: 900; }
        .inv-brand-name { font-size: 16px; font-weight: 800; color: var(--ink); }
        .inv-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
        .inv-title { text-align: center; }
        .inv-title h1 { font-size: 20px; font-weight: 800; color: var(--ink); margin: 0; line-height: 1.1; }
        .inv-title .page-of { display: block; font-size: 10.5px; font-weight: 600; color: var(--ink3); margin-top: 4px; }
        .inv-corner { text-align: left; direction: ltr; font-feature-settings: "tnum"; }
        .inv-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .inv-corner .val { font-size: 18px; font-weight: 800; color: var(--accent); line-height: 1; margin-top: 3px; }

        .inv-meta { display: grid; grid-template-columns: repeat(3, 1fr); padding-top: 12px; }
        .inv-meta-cell { padding: 7px 12px; border-left: 1px solid var(--line); }
        .inv-meta-cell:last-child { border-left: none; padding-left: 0; }
        .inv-meta-cell:first-child { padding-right: 0; }
        .inv-meta-cell .k { font-size: 10px; color: var(--ink3); font-weight: 600; margin-bottom: 3px; }
        .inv-meta-cell .v { font-size: 12.5px; font-weight: 700; color: var(--ink); }

        .inv-parties { margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 10px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
        .inv-party-block .role { font-size: 10px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .inv-party-block .name { font-size: 13px; font-weight: 800; color: var(--ink); margin-bottom: 4px; }
        .inv-party-block .detail { font-size: 10.5px; color: var(--ink2); line-height: 1.7; }
        .inv-party-block .detail.ltr { direction: ltr; text-align: right; font-feature-settings: "tnum"; }

        .inv-table { width: 100%; border-collapse: collapse; font-size: 11px; }
        .inv-table tr { page-break-inside: avoid; break-inside: avoid; }
        .inv-table th { background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 10.5px; padding: 8px 6px; text-align: center; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); }
        .inv-table td { padding: 8px 6px; border-bottom: 1px solid var(--line2); vertical-align: middle; }
        .inv-table .num { text-align: center; color: var(--ink3); font-weight: 600; width: 30px; }
        .inv-table .prod { font-weight: 600; }
        .inv-table .prod .code { font-size: 10px; color: var(--ink3); font-weight: 500; margin-top: 1px; direction: ltr; }
        .inv-table .prod .desc.opts { font-weight: 600; color: #222; }
        .desc { font-size: 10px; color: var(--ink2); margin-top: 2px; line-height: 1.4; }
        .inv-table .amt { text-align: end; font-feature-settings: "tnum"; padding-left: 10px; }
        .inv-table .amt.dash { text-align: center; direction: rtl; padding-left: 6px; padding-right: 6px; }
        .inv-table .qty { text-align: center; font-feature-settings: "tnum"; }
        .inv-table .amt.total { font-weight: 700; }

        .inv-table .carry-from td { background: #fff7ed; border-top: 1px solid var(--ink2); border-bottom: 1px dashed var(--line); padding: 7px 6px; font-weight: 700; font-size: 10.5px; }
        .inv-table .carry-from .lbl { text-align: right; padding-right: 10px; color: var(--ink2); }
        .inv-table .page-subtotal td { background: var(--soft); border-top: 1px dashed var(--ink2); padding: 7px 6px; font-weight: 700; font-size: 10.5px; color: var(--ink2); }
        .inv-table .page-subtotal .lbl { text-align: right; padding-right: 10px; }
        .inv-table .carry-to td { background: #eff6ff; border-top: 1px dashed var(--line); border-bottom: 1px solid var(--ink2); padding: 7px 6px; font-weight: 800; font-size: 10.5px; }
        .inv-table .carry-to .lbl { text-align: right; padding-right: 10px; color: var(--ink2); }
        .inv-table .grand-total td { background: var(--soft); border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); padding: 9px 6px; font-weight: 800; font-size: 11.5px; }
        .inv-table .grand-total .lbl { text-align: right; padding-right: 10px; }

        .inv-cont-note { margin-top: 6px; text-align: center; font-size: 10px; color: var(--ink3); font-weight: 700; padding: 5px; border: 1px dashed var(--line); border-radius: 5px; }

        .inv-totals { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; padding-top: 12px; }
        .inv-totals .words { padding: 8px 12px; border: 1px dashed var(--ink2); border-radius: 6px; font-size: 11px; line-height: 1.7; }
        .inv-totals .words .k { color: var(--ink3); font-weight: 700; margin-bottom: 4px; font-size: 10px; }
        .inv-totals .words .v { color: var(--ink); font-weight: 700; }
        .inv-totals .summary { display: flex; flex-direction: column; gap: 4px; }
        .inv-totals .row { display: flex; justify-content: space-between; padding: 4px 8px; font-size: 11px; }
        .inv-totals .row.head { background: var(--soft); border-radius: 4px; }
        .inv-totals .row .lbl { color: var(--ink2); font-weight: 600; }
        .inv-totals .row .val { font-weight: 700; font-feature-settings: "tnum"; }
        .inv-totals .row.payable { border-top: 1px solid var(--ink); margin-top: 4px; padding-top: 7px; }
        .inv-totals .row.payable .lbl { color: var(--ink); font-weight: 800; font-size: 13px; }
        .inv-totals .row.payable .val { color: var(--accent); font-weight: 900; font-size: 14px; }
        .inv-totals .row.balance .val { color: #b04135; font-weight: 800; }

        .inv-signatures { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; padding-top: 14px; break-inside: avoid; page-break-inside: avoid; }
        .inv-sig { text-align: center; }
        .inv-sig .role { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 50px; }
        .inv-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10px; color: var(--ink3); font-weight: 500; }

        .inv-foot { padding-top: 8px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: var(--ink3); font-weight: 500; }
        .inv-foot .left { display: flex; gap: 12px; }
        .inv-foot b { color: var(--ink2); font-weight: 700; }
      `}</style>

      <div className="no-print sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-6 py-3 flex items-center justify-between z-10">
        <Button variant="ghost" iconStart={<ArrowRight size={14} />} onClick={() => window.close()}>
          بستن
        </Button>
        <Button variant="primary" iconStart={<Printer size={14} />} onClick={() => window.print()}>
          چاپ مجدد
        </Button>
      </div>

      {/* پاس اندازه‌گیری: همه‌ی سطرها یک‌بار نامرئی رندر می‌شوند تا ارتفاع واقعی خوانده شود */}
      <table
        aria-hidden="true"
        className="inv-table"
        style={{ position: 'absolute', visibility: 'hidden', width: '186mm', top: 0, left: '-9999px', pointerEvents: 'none' }}
      >
        <colgroup>
          <col style={{ width: '6%' }} />
          <col style={{ width: '32%' }} />
          <col style={{ width: '10%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '14%' }} />
        </colgroup>
        <tbody ref={measureRef}>
          {lines.map((l) => {
            const product = productMap.get(l.product_id);
            return (
              <tr key={`measure-${l.id}`} data-measure-row>
                <td className="num">{toFa(l.line_no)}</td>
                <td className="prod">
                  {product ? (
                    <>
                      <div>{product.name}</div>
                      <div className="code">{product.code} • {product.base_unit}</div>
                    </>
                  ) : (
                    <div>{l.product_id.slice(0, 8)}</div>
                  )}
                  {l.options_summary && <div className="desc opts">{l.options_summary}</div>}
                  {l.description && <div className="desc">{l.description}</div>}
                </td>
                <td className="qty">{qtyDisplay(l)}</td>
                <td className="amt">{unitPriceDisplay(l)}</td>
                <td className={Number(l.discount_amount) > 0 ? "amt" : "amt dash"}>{Number(l.discount_amount) > 0 ? formatNumber(l.discount_amount) : DASH}</td>
                <td className={Number(l.tax_amount) > 0 ? "amt" : "amt dash"}>{Number(l.tax_amount) > 0 ? formatNumber(l.tax_amount) : DASH}</td>
                <td className="amt total">{formatNumber(l.line_total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="invoice-print-root">
        {pages.map((page, pageIdx) => (
          <div className="invoice-page-sheet" key={`inv-page-${page.startIndex}`}>
            <div className="inv-head">
              <div className="inv-brand">
                <div className="inv-logo">{tenantInitial}</div>
                <div>
                  <div className="inv-brand-name">{tenantName}</div>
                  <div className="inv-brand-sub">صادرکننده فاکتور</div>
                </div>
              </div>
              <div className="inv-title">
                <h1>{docTypeLabel}</h1>
                {totalPages > 1 && (
                  <span className="page-of">صفحه {toFa(pageIdx + 1)} از {toFa(totalPages)}</span>
                )}
              </div>
              <div className="inv-corner">
                <div className="lbl">شماره فاکتور</div>
                <div className="val">#{toFa(document.document_number)}</div>
              </div>
            </div>

            <div className="inv-top-extras">
            {page.isFirst && (
              <>
                <div className="inv-meta">
                  <div className="inv-meta-cell">
                    <div className="k">تاریخ فاکتور</div>
                    <div className="v">{formatIsoJalali(document.document_date, DASH)}</div>
                  </div>
                  <div className="inv-meta-cell">
                    <div className="k">تاریخ سررسید</div>
                    <div className="v">{document.due_date ? formatIsoJalali(document.due_date, DASH) : DASH}</div>
                  </div>
                  <div className="inv-meta-cell">
                    <div className="k">شماره مرجع</div>
                    <div className="v">{document.reference || DASH}</div>
                  </div>
                </div>

                <div className="inv-parties">
                  <div className="inv-party-block">
                    <div className="role">طرف معامله (خریدار)</div>
                    <div className="name">{customer?.name || DASH}</div>
                    <div className="detail">
                      {customer?.address && <div>{customer.address}</div>}
                      {customer?.city && <div>{customer.city}</div>}
                    </div>
                    <div className="detail ltr">
                      {customer?.national_id && <div>کد ملی: {customer.national_id}</div>}
                      {customer?.phone && <div>تلفن: {customer.phone}</div>}
                      {customer?.postal_code && <div>کدپستی: {customer.postal_code}</div>}
                    </div>
                  </div>
                  <div className="inv-party-block">
                    <div className="role">یادداشت‌ها</div>
                    <div className="detail">{document.description || DASH}</div>
                  </div>
                </div>
              </>
            )}
            </div>

            <div className="inv-body">

            <table className="inv-table">
              <colgroup>
                <col style={{ width: '4%' }} />
                <col style={{ width: '34%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '14%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '14%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>ردیف</th>
                  <th style={{ textAlign: 'right' }}>کالا / خدمت</th>
                  <th>تعداد</th>
                  <th>قیمت واحد</th>
                  <th>تخفیف</th>
                  <th>مالیات</th>
                  <th>جمع</th>
                </tr>
              </thead>
              <tbody>
                {!page.isFirst && (
                  <tr className="carry-from">
                    <td colSpan={2} className="lbl">نقل از صفحه قبل</td>
                    <td className="qty">{formatNumber(page.carryFromPrev.quantity)}</td>
                    <td className="amt">{formatNumber(page.carryFromPrev.subtotal)}</td>
                    <td className="amt">{formatNumber(page.carryFromPrev.discount)}</td>
                    <td className="amt">{formatNumber(page.carryFromPrev.tax)}</td>
                    <td className="amt total">{formatNumber(page.carryFromPrev.total)}</td>
                  </tr>
                )}

                {page.rows.map((l) => {
                  const product = productMap.get(l.product_id);
                  return (
                    <tr key={l.id}>
                      <td className="num">{toFa(l.line_no)}</td>
                      <td className="prod">
                        {product ? (
                          <>
                            <div>{product.name}</div>
                            <div className="code">{product.code} • {product.base_unit}</div>
                          </>
                        ) : (
                          <div>{l.product_id.slice(0, 8)}</div>
                        )}
                        {l.options_summary && <div className="desc opts">{l.options_summary}</div>}
                  {l.description && <div className="desc">{l.description}</div>}
                      </td>
                      <td className="qty">{formatNumber(l.quantity)}</td>
                      <td className="amt">{formatNumber(l.unit_price)}</td>
                      <td className={Number(l.discount_amount) > 0 ? "amt" : "amt dash"}>{Number(l.discount_amount) > 0 ? formatNumber(l.discount_amount) : DASH}</td>
                      <td className={Number(l.tax_amount) > 0 ? "amt" : "amt dash"}>{Number(l.tax_amount) > 0 ? formatNumber(l.tax_amount) : DASH}</td>
                      <td className="amt total">{formatNumber(l.line_total)}</td>
                    </tr>
                  );
                })}

                {!page.isLast && (
                  <>
                    <tr className="page-subtotal">
                      <td colSpan={2} className="lbl">جمع این صفحه</td>
                      <td className="qty">{formatNumber(page.pageTotals.quantity)}</td>
                      <td className="amt">{formatNumber(page.pageTotals.subtotal)}</td>
                      <td className="amt">{formatNumber(page.pageTotals.discount)}</td>
                      <td className="amt">{formatNumber(page.pageTotals.tax)}</td>
                      <td className="amt total">{formatNumber(page.pageTotals.total)}</td>
                    </tr>
                    <tr className="carry-to">
                      <td colSpan={2} className="lbl">نقل به صفحه بعد</td>
                      <td className="qty">{formatNumber(page.carryToNext.quantity)}</td>
                      <td className="amt">{formatNumber(page.carryToNext.subtotal)}</td>
                      <td className="amt">{formatNumber(page.carryToNext.discount)}</td>
                      <td className="amt">{formatNumber(page.carryToNext.tax)}</td>
                      <td className="amt total">{formatNumber(page.carryToNext.total)}</td>
                    </tr>
                  </>
                )}

                {page.isLast && (
                  <tr className="grand-total">
                    <td colSpan={2} className="lbl">جمع کل سطرها</td>
                    <td className="qty">{formatNumber(page.carryToNext.quantity)}</td>
                    <td className="amt">{formatNumber(document.subtotal)}</td>
                    <td className="amt">{formatNumber(document.discount_amount)}</td>
                    <td className="amt">{formatNumber(document.tax_amount)}</td>
                    <td className="amt total">{formatNumber(document.total_amount)}</td>
                  </tr>
                )}
              </tbody>
            </table>

            {!page.isLast && <div className="inv-cont-note">ادامه دارد ←</div>}

            {page.isLast && (
                <div className="inv-totals">
                  <div className="words">
                    <div className="k">مبلغ قابل پرداخت به حروف:</div>
                    <div className="v">{amountToPersianWords(document.total_amount)} ریال</div>
                  </div>
                  <div className="summary">
                    <div className="row head"><span className="lbl">جمع قبل تخفیف</span><span className="val">{formatNumber(document.subtotal)}</span></div>
                    {Number(document.discount_amount) > 0 && (
                      <div className="row"><span className="lbl">مجموع تخفیف{Number(document.overall_discount_pct) > 0 ? ` (${toFa(document.overall_discount_pct)}٪)` : ''}</span><span className="val">-{formatNumber(document.discount_amount)}</span></div>
                    )}
                    {Number(document.tax_amount) > 0 && (
                      <div className="row"><span className="lbl">مالیات بر ارزش افزوده</span><span className="val">{formatNumber(document.tax_amount)}</span></div>
                    )}
                    <div className="row payable"><span className="lbl">قابل پرداخت</span><span className="val">{formatNumber(document.total_amount)}</span></div>
                    {Number(document.paid_amount) > 0 && (
                      <>
                        <div className="row"><span className="lbl">پرداخت‌شده</span><span className="val">{formatNumber(document.paid_amount)}</span></div>
                        <div className="row balance"><span className="lbl">مانده</span><span className="val">{formatNumber(balance)}</span></div>
                      </>
                    )}
                  </div>
                </div>
            )}
            </div>

            <div className="inv-bottom-block">
            {page.isLast && (
                <div className="inv-signatures">
                  <div className="inv-sig">
                    <div className="role">امضاء و مهر فروشنده</div>
                    <div className="line">تاریخ و امضاء</div>
                  </div>
                  <div className="inv-sig">
                    <div className="role">امضاء و مهر خریدار</div>
                    <div className="line">تاریخ و امضاء</div>
                  </div>
                </div>
            )}
            </div>

            <div className="inv-foot-wrap">
            <div className="inv-foot">
              <div className="left">
                <span><b>شماره فاکتور:</b> #{toFa(document.document_number)}</span>
                <span><b>چاپ:</b> {toFa(printedAt || DASH)}</span>
                {totalPages > 1 && <span><b>صفحه:</b> {toFa(pageIdx + 1)} از {toFa(totalPages)}</span>}
              </div>
              <div>صادرشده توسط سامانه ریکار</div>
            </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// buildPages — تبدیل محدوده‌های اندازه‌گیری‌شده به صفحات با جمع‌های نقل/انتقال
function buildPages(
  lines: SalesDocument['lines'],
  ranges: MeasuredPageRange[],
): InvoicePage<SalesDocument['lines'][number]>[] {
  const num = (v: string | number) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
  };
  const sum = (rows: SalesDocument['lines']): InvoiceLineTotals =>
    rows.reduce<InvoiceLineTotals>(
      (acc, l) => ({
        quantity: acc.quantity + num(l.quantity),
        subtotal: acc.subtotal + num(l.quantity) * num(l.unit_price),
        discount: acc.discount + num(l.discount_amount),
        tax: acc.tax + num(l.tax_amount),
        total: acc.total + num(l.line_total),
      }),
      { ...INVOICE_TOTALS_ZERO },
    );

  // اگر اندازه‌گیری هنوز آماده نیست، یک صفحه با همه‌ی سطرها (تا چاپ زودهنگام رخ ندهد)
  if (ranges.length === 0) {
    return [{
      rows: lines,
      startIndex: 0,
      carryFromPrev: { ...INVOICE_TOTALS_ZERO },
      pageTotals: sum(lines),
      carryToNext: sum(lines),
      isFirst: true,
      isLast: true,
    }];
  }

  let carry: InvoiceLineTotals = { ...INVOICE_TOTALS_ZERO };
  return ranges.map((r) => {
    const rows = lines.slice(r.start, r.end);
    const pageTotals = sum(rows);
    const carryFromPrev = carry;
    const carryToNext: InvoiceLineTotals = {
      quantity: carryFromPrev.quantity + pageTotals.quantity,
      subtotal: carryFromPrev.subtotal + pageTotals.subtotal,
      discount: carryFromPrev.discount + pageTotals.discount,
      tax: carryFromPrev.tax + pageTotals.tax,
      total: carryFromPrev.total + pageTotals.total,
    };
    carry = carryToNext;
    return {
      rows,
      startIndex: r.start,
      carryFromPrev,
      pageTotals,
      carryToNext,
      isFirst: r.isFirst,
      isLast: r.isLast,
    };
  });
}
