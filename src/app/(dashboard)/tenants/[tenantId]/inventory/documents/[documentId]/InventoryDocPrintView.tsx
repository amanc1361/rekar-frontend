'use client';

import { useMemo, useEffect, useRef } from 'react';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { DOC_TYPE_LABELS, isIncomingDoc } from '@/features/inventory/helpers';
import type { InventoryDocument, Warehouse, Product, Tenant } from '@/types/api';
import { buildInventoryPagesFromRanges } from '@/lib/print/inventoryDocPagination';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';

type Props = {
  document: InventoryDocument;
  warehouses: Warehouse[];
  products: Product[];
  tenant?: Tenant | null;
  printDate: string;
};

const DASH = '—';

const STATUS_LABEL: Record<string, { label: string; bg: string; color: string }> = {
  draft:     { label: 'پیش‌نویس',  bg: '#fef3c7', color: '#92400e' },
  confirmed: { label: 'تأیید شده',  bg: '#dcfce7', color: '#15803d' },
  voided:    { label: 'لغوشده',       bg: '#fee2e2', color: '#991b1b' },
};

export function InventoryDocPrintView({ document, warehouses, products, tenant = null, printDate }: Props) {
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(' · ');

  const lines = document.lines;
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(lines.length, {
    firstBodyHeight: 480,
    middleBodyHeight: 640,
    lastBodyHeight: 420,
    carryRowHeight: 32,
    footerRowsHeight: 64,
  });
  const pages = useMemo(
    () => buildInventoryPagesFromRanges(lines, ranges),
    [lines, ranges],
  );
  const totalPages = pages.length;
  const docTypeLabel = DOC_TYPE_LABELS[document.document_type] || 'سند انبار';
  const incoming = isIncomingDoc(document.document_type);
  const isTransfer = document.document_type === 'transfer';

  // accent بر اساس نوع سند
  const accentColor = incoming ? '#15803d' : isTransfer ? '#7c3aed' : '#b04135';

  const sourceWh = warehouses.find((w) => w.id === document.source_warehouse_id);
  const destWh = warehouses.find((w) => w.id === document.destination_warehouse_id);
  const status = STATUS_LABEL[document.status] || STATUS_LABEL.draft;

  const printRequested = useRef(false);
  useEffect(() => {
    const onReq = () => { printRequested.current = true; tryPrint(); };
    const tryPrint = () => {
      if (printRequested.current && ready) {
        printRequested.current = false;
        window.setTimeout(() => window.print(), 60);
      }
    };
    window.addEventListener('rekar:print-request', onReq);
    tryPrint();
    return () => window.removeEventListener('rekar:print-request', onReq);
  }, [ready]);

  return (
    <>
      <table
        aria-hidden="true"
        style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: '11px', pointerEvents: 'none', zIndex: -1 }}
      >
        <colgroup>
          <col style={{ width: '4%' }} />
          <col style={{ width: '10%' }} />
          <col style={{ width: '32%' }} />
          <col style={{ width: '11%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '15%' }} />
          <col style={{ width: 'auto' }} />
        </colgroup>
        <tbody ref={measureRef}>
          {lines.map((l) => {
            const product = { code: l.product_code ?? '', name: l.product_name ?? '', base_unit: l.base_unit ?? '' };
            return (
              <tr key={`m-inv-${l.id}`} data-measure-row>
                <td style={{ padding: '7px 8px', lineHeight: 1.5 }}>{toFa(l.line_no)}</td>
                <td style={{ padding: '7px 8px' }}>{product ? toFa(product.code) : DASH}</td>
                <td style={{ padding: '7px 8px', lineHeight: 1.5 }}>
                  {product?.name || DASH}
                  {l.description ? <div>{l.description}</div> : null}
                </td>
                <td style={{ padding: '7px 8px' }}>{formatNumber(l.quantity)}</td>
                <td style={{ padding: '7px 8px' }}>{formatNumber(l.unit_cost)}</td>
                <td style={{ padding: '7px 8px' }}>{formatNumber(l.total_cost)}</td>
                <td />
              </tr>
            );
          })}
        </tbody>
      </table>

    <section className="inv-doc-print" aria-hidden="true">
      <style>{`
        .inv-doc-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .inv-doc-print, .inv-doc-print * { visibility: visible !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .inv-doc-print {
            --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
            --line2: #f3f4f6; --accent: ${accentColor}; --soft: #f7f9fc;
            display: block !important; position: absolute; inset: 0; background: #fff;
            color: var(--ink); direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif;
          }

          .ivd-sheet {
            width: 210mm; height: 297mm; padding: 14mm 12mm 12mm; background: #fff;
            display: grid; grid-template-rows: auto auto 1fr auto auto;
            page-break-after: always; break-after: page;
            box-sizing: border-box; overflow: hidden;
          }
          .ivd-sheet:last-child { page-break-after: auto; break-after: auto; }

          .ivd-head { grid-row: 1; }
          .ivd-top-extras { grid-row: 2; }
          .ivd-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 12px; }
          .ivd-bottom-block { grid-row: 4; padding-top: 8px; }
          .ivd-foot-wrap { grid-row: 5; }

          .ivd-head { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
          .ivd-brand { display: flex; align-items: center; gap: 10px; }
          .ivd-logo { width: 42px; height: 42px; border-radius: 10px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 20px; font-weight: 900; }
          .ivd-brand-name { font-size: 16px; font-weight: 800; }
          .ivd-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
          .ivd-title { text-align: center; }
          .ivd-title h1 { font-size: 19px; font-weight: 800; margin: 0; line-height: 1.1; }
          .ivd-title .sub { font-size: 11px; color: var(--ink2); margin-top: 3px; font-weight: 600; }
          .ivd-title .page-of { display: block; font-size: 10px; font-weight: 600; color: var(--ink3); margin-top: 3px; }
          .ivd-corner { text-align: left; direction: ltr; }
          .ivd-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
          .ivd-corner .val { font-size: 18px; font-weight: 800; color: var(--accent); line-height: 1; margin-top: 3px; }

          .ivd-status-pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: ${status.bg}; color: ${status.color}; }

          .ivd-meta { display: grid; grid-template-columns: repeat(3, 1fr); }
          .ivd-meta-cell { padding: 7px 12px; border-left: 1px solid var(--line); }
          .ivd-meta-cell:last-child { border-left: none; padding-left: 0; }
          .ivd-meta-cell:first-child { padding-right: 0; }
          .ivd-meta-cell .k { font-size: 10px; color: var(--ink3); font-weight: 600; margin-bottom: 3px; }
          .ivd-meta-cell .v { font-size: 12.5px; font-weight: 700; color: var(--ink); }

          .ivd-warehouses { margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 10px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
          .ivd-warehouses .wh-block { padding: 8px 12px; background: var(--soft); border-radius: 6px; border-right: 3px solid var(--accent); }
          .ivd-warehouses .wh-block .role { font-size: 10px; color: var(--ink3); font-weight: 700; margin-bottom: 3px; }
          .ivd-warehouses .wh-block .name { font-size: 13px; font-weight: 800; color: var(--ink); }

          .ivd-narration { margin-top: 10px; padding: 8px 0; display: flex; gap: 10px; align-items: baseline; border-bottom: 1px solid var(--line); }
          .ivd-narration .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; flex-shrink: 0; }
          .ivd-narration .v { font-size: 11.5px; color: var(--ink); line-height: 1.6; }

          .ivd-table { width: 100%; border-collapse: collapse; font-size: 11px; }
          .ivd-table tr { page-break-inside: avoid; break-inside: avoid; }
          .ivd-table th { background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 10.5px; padding: 8px 6px; text-align: center; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); }
          .ivd-table td { padding: 8px 6px; border-bottom: 1px solid var(--line2); vertical-align: middle; }
          .ivd-table .num { text-align: center; color: var(--ink3); font-weight: 600; width: 32px; }
          .ivd-table .code { text-align: center; color: var(--ink2); font-feature-settings: "tnum"; width: 78px; font-family: monospace; font-size: 10px; }
          .ivd-table .prod { font-weight: 600; }
          .ivd-table .prod .name { font-size: 11.5px; }
          .ivd-table .prod .unit { font-size: 9.5px; color: var(--ink3); font-weight: 500; margin-top: 1px; }
          .ivd-table .desc { color: var(--ink2); font-size: 10.5px; }
          .ivd-table .qty { text-align: center; font-feature-settings: "tnum"; font-weight: 700; width: 70px; }
          .ivd-table .amt { text-align: end; padding-left: 10px; font-feature-settings: "tnum"; width: 95px; }
          .ivd-table .amt.dash { text-align: center; direction: rtl; padding-left: 6px; padding-right: 6px; }
          .ivd-table .amt.total { font-weight: 700; }

          .ivd-table .carry-from td { background: #fff7ed; border-top: 1px solid var(--ink2); border-bottom: 1px dashed var(--line); padding: 7px 6px; font-weight: 700; font-size: 10.5px; }
          .ivd-table .carry-from .lbl { text-align: right; padding-right: 10px; color: var(--ink2); }
          .ivd-table .page-subtotal td { background: var(--soft); border-top: 1px dashed var(--ink2); padding: 7px 6px; font-weight: 700; font-size: 10.5px; color: var(--ink2); }
          .ivd-table .page-subtotal .lbl { text-align: right; padding-right: 10px; }
          .ivd-table .carry-to td { background: #eff6ff; border-top: 1px dashed var(--line); border-bottom: 1px solid var(--ink2); padding: 7px 6px; font-weight: 800; font-size: 10.5px; }
          .ivd-table .carry-to .lbl { text-align: right; padding-right: 10px; color: var(--ink2); }
          .ivd-table .grand-total td { background: var(--soft); border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); padding: 9px 6px; font-weight: 800; font-size: 11.5px; }
          .ivd-table .grand-total .lbl { text-align: right; padding-right: 10px; }
          .ivd-table .qty-only td { font-style: italic; }

          .ivd-cont-note { margin-top: 6px; text-align: center; font-size: 10px; color: var(--ink3); font-weight: 700; padding: 5px; border: 1px dashed var(--line); border-radius: 5px; }

          .ivd-totals-summary { padding: 10px 14px; background: var(--soft); border: 1px solid var(--line); border-radius: 6px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
          .ivd-totals-summary .cell { text-align: center; }
          .ivd-totals-summary .cell .k { font-size: 10px; color: var(--ink3); font-weight: 700; margin-bottom: 3px; }
          .ivd-totals-summary .cell .v { font-size: 14px; font-weight: 800; color: var(--ink); font-feature-settings: "tnum"; }
          .ivd-totals-summary .cell .v.accent { color: var(--accent); }

          .ivd-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; padding-top: 14px; break-inside: avoid; page-break-inside: avoid; }
          .ivd-sig { text-align: center; }
          .ivd-sig .role { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 50px; }
          .ivd-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10px; color: var(--ink3); font-weight: 500; }

          .ivd-foot { padding-top: 8px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: var(--ink3); font-weight: 500; }
          .ivd-foot .left { display: flex; gap: 12px; }
          .ivd-foot b { color: var(--ink2); font-weight: 700; }
        }
      `}</style>

      {pages.map((page, pageIdx) => (
        <div className="ivd-sheet" key={`ivd-page-${page.startIndex}`}>
          <div className="ivd-head">
            <div className="ivd-brand">
              <div className="ivd-logo">{tenantInitial}</div>
              <div>
                <div className="ivd-brand-name">{tenantName}</div>
                <div className="ivd-brand-sub">{tenantOfficialName}{identifiers ? ` · ${identifiers}` : ''}</div>
              </div>
            </div>
            <div className="ivd-title">
              <h1>{docTypeLabel}</h1>
              <div className="sub">
                <span className="ivd-status-pill">{status.label}</span>
              </div>
              {totalPages > 1 && (
                <span className="page-of">صفحه {toFa(pageIdx + 1)} از {toFa(totalPages)}</span>
              )}
            </div>
            <div className="ivd-corner">
              <div className="lbl">شماره سند</div>
              <div className="val">#{toFa(document.document_number)}</div>
            </div>
          </div>

            <div className="ivd-top-extras">
          {page.isFirst && (
            <>
              <div className="ivd-meta">
                <div className="ivd-meta-cell">
                  <div className="k">تاریخ سند</div>
                  <div className="v">{formatIsoJalali(document.document_date, DASH)}</div>
                </div>
                <div className="ivd-meta-cell">
                  <div className="k">شماره مرجع</div>
                  <div className="v">{document.reference || DASH}</div>
                </div>
                <div className="ivd-meta-cell">
                  <div className="k">جهت گردش</div>
                  <div className="v">{incoming ? '↓ ورود به انبار' : isTransfer ? '↔ انتقال بین انبار' : '↑ خروج از انبار'}</div>
                </div>
              </div>

              <div className="ivd-warehouses">
                {sourceWh ? (
                  <div className="wh-block">
                    <div className="role">{isTransfer ? 'انبار مبدأ' : (incoming ? '' : 'انبار خروج')}</div>
                    <div className="name">{sourceWh.name}</div>
                  </div>
                ) : (
                  <div />
                )}
                {destWh ? (
                  <div className="wh-block">
                    <div className="role">{isTransfer ? 'انبار مقصد' : 'انبار ورود'}</div>
                    <div className="name">{destWh.name}</div>
                  </div>
                ) : (
                  <div />
                )}
              </div>

              {document.description && (
                <div className="ivd-narration">
                  <span className="k">شرح کلی:</span>
                  <span className="v">{document.description}</span>
                </div>
              )}
            </>
          )}
            </div>

            <div className="ivd-body">
          <table className="ivd-table">
            <colgroup>
              <col style={{ width: '4%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '32%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: 'auto' }} />
            </colgroup>
            <thead>
              <tr>
                <th>ردیف</th>
                <th>کد کالا</th>
                <th style={{ textAlign: 'right' }}>نام کالا</th>
                <th>مقدار</th>
                <th>قیمت واحد</th>
                <th>مبلغ کل</th>
                <th style={{ textAlign: 'right' }}>شرح</th>
              </tr>
            </thead>
            <tbody>
              {!page.isFirst && (
                <tr className="carry-from">
                  <td colSpan={3} className="lbl">نقل از صفحه قبل</td>
                  <td className="qty">{formatNumber(page.carryFromPrev.quantity)}</td>
                  <td className="amt dash">—</td>
                  <td className={page.carryFromPrev.totalCost > 0 ? "amt total" : "amt total dash"}>{page.carryFromPrev.totalCost > 0 ? formatNumber(page.carryFromPrev.totalCost) : DASH}</td>
                  <td></td>
                </tr>
              )}

              {page.rows.map((l) => {
                const product = { code: l.product_code ?? '', name: l.product_name ?? '', base_unit: l.base_unit ?? '' };
                return (
                  <tr key={l.id}>
                    <td className="num">{toFa(l.line_no)}</td>
                    <td className="code">{product ? toFa(product.code) : DASH}</td>
                    <td className="prod">
                      <div className="name">{product.name || l.variant_id.slice(0, 8)}</div>
                      {product?.base_unit && <div className="unit">واحد: {product.base_unit}</div>}
                    </td>
                    <td className="qty">{formatNumber(l.quantity)}</td>
                    <td className={Number(l.unit_cost) > 0 ? "amt" : "amt dash"}>{Number(l.unit_cost) > 0 ? formatNumber(l.unit_cost) : DASH}</td>
                    <td className={Number(l.total_cost) > 0 ? "amt total" : "amt total dash"}>{Number(l.total_cost) > 0 ? formatNumber(l.total_cost) : DASH}</td>
                    <td className="desc">{l.description || DASH}</td>
                  </tr>
                );
              })}

              {!page.isLast && (
                <>
                  <tr className="page-subtotal">
                    <td colSpan={3} className="lbl">جمع این صفحه</td>
                    <td className="qty">{formatNumber(page.pageTotals.quantity)}</td>
                    <td className="amt dash">—</td>
                    <td className={page.pageTotals.totalCost > 0 ? "amt total" : "amt total dash"}>{page.pageTotals.totalCost > 0 ? formatNumber(page.pageTotals.totalCost) : DASH}</td>
                    <td></td>
                  </tr>
                  <tr className="carry-to">
                    <td colSpan={3} className="lbl">نقل به صفحه بعد</td>
                    <td className="qty">{formatNumber(page.carryToNext.quantity)}</td>
                    <td className="amt dash">—</td>
                    <td className={page.carryToNext.totalCost > 0 ? "amt total" : "amt total dash"}>{page.carryToNext.totalCost > 0 ? formatNumber(page.carryToNext.totalCost) : DASH}</td>
                    <td></td>
                  </tr>
                </>
              )}

              {page.isLast && (
                <tr className="grand-total">
                  <td colSpan={3} className="lbl">جمع کل ({toFa(document.lines.length)} ردیف)</td>
                  <td className="qty">{formatNumber(page.carryToNext.quantity)}</td>
                  <td className="amt dash">—</td>
                  <td className={page.carryToNext.totalCost > 0 ? "amt total" : "amt total dash"}>{page.carryToNext.totalCost > 0 ? formatNumber(page.carryToNext.totalCost) : DASH}</td>
                  <td></td>
                </tr>
              )}
            </tbody>
          </table>

          {!page.isLast && <div className="ivd-cont-note">ادامه دارد ←</div>}

          {page.isLast && (
              <div className="ivd-totals-summary">
                <div className="cell">
                  <div className="k">تعداد اقلام</div>
                  <div className="v">{toFa(document.lines.length)} ردیف</div>
                </div>
                <div className="cell">
                  <div className="k">جمع مقدار</div>
                  <div className="v accent">{formatNumber(page.carryToNext.quantity)}</div>
                </div>
                <div className="cell">
                  <div className="k">ارزش کل</div>
                  <div className="v accent">{page.carryToNext.totalCost > 0 ? `${formatNumber(page.carryToNext.totalCost)} ریال` : DASH}</div>
                </div>
              </div>
          )}
            </div>

            <div className="ivd-bottom-block">
          {page.isLast && (
              <div className="ivd-signatures">
                <div className="ivd-sig">
                  <div className="role">{incoming ? 'تحویل‌دهنده' : 'تحویل‌گیرنده'}</div>
                  <div className="line">امضاء و تاریخ</div>
                </div>
                <div className="ivd-sig">
                  <div className="role">انباردار</div>
                  <div className="line">امضاء و تاریخ</div>
                </div>
                <div className="ivd-sig">
                  <div className="role">تأییدکننده / مدیریت</div>
                  <div className="line">امضاء و تاریخ</div>
                </div>
              </div>
          )}
            </div>

            <div className="ivd-foot-wrap">
          <div className="ivd-foot">
            <div className="left">
              <span><b>شماره سند:</b> #{toFa(document.document_number)}</span>
              <span><b>چاپ:</b> {toFa(printDate || DASH)}</span>
              {totalPages > 1 && <span><b>صفحه:</b> {toFa(pageIdx + 1)} از {toFa(totalPages)}</span>}
            </div>
            <div>ریکار · نرم‌افزار جامع حسابداری</div>
          </div>
            </div>
        </div>
      ))}
    </section>
    </>
  );
}
