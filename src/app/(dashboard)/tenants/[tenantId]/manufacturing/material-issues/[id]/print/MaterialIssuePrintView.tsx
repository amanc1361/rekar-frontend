'use client';

import { useEffect, useState, useMemo } from 'react';
import { Printer, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { MaterialIssue, MaterialIssueItem } from '@/features/manufacturing/types';
import type { Tenant } from '@/types/api';
import { buildInventoryPagesFromRanges } from '@/lib/print/inventoryDocPagination';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';

type Props = {
  issue: MaterialIssue;
  tenant?: Tenant | null;
};

const DASH = '—';

const STATUS_LABEL: Record<string, { label: string; bg: string; color: string }> = {
  draft:     { label: 'پیش‌نویس',  bg: '#fef3c7', color: '#92400e' },
  posted:    { label: 'ثبت قطعی',   bg: '#dcfce7', color: '#15803d' },
  cancelled: { label: 'لغو شده',    bg: '#fee2e2', color: '#991b1b' },
};

// adapter — map MaterialIssueItem to InventoryLineLike
function asLine(item: MaterialIssueItem): {
  id: string;
  line_no: number;
  quantity: string | number;
  unit_cost: string | number;
  total_cost: string | number;
  description?: string;
} {
  return {
    id: item.id,
    line_no: item.sort_order || 0,
    quantity: item.quantity,
    unit_cost: item.unit_cost,
    total_cost: item.total_cost,
    description: item.notes,
  };
}

export function MaterialIssuePrintView({ issue, tenant = null }: Props) {
  const [printedAt, setPrintedAt] = useState('');

  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean).join(' · ');

  const linesAdapted = useMemo(() => issue.items.map(asLine), [issue.items]);
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(linesAdapted.length, {
    firstBodyHeight: 480,
    middleBodyHeight: 640,
    lastBodyHeight: 420,
    carryRowHeight: 32,
    footerRowsHeight: 64,
  });
  const pages = useMemo(
    () => buildInventoryPagesFromRanges(linesAdapted, ranges),
    [linesAdapted, ranges],
  );
  const totalPages = pages.length;
  const status = STATUS_LABEL[issue.status] || STATUS_LABEL.draft;

  // چاپ خودکار فقط بعد از آماده‌شدن صفحه‌بندی اندازه‌گیری‌شده
  useEffect(() => {
    setPrintedAt(new Date().toLocaleDateString('fa-IR'));
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => window.print(), 200);
    return () => clearTimeout(t);
  }, [ready]);

  return (
    <>
      {/* ─── Measure pass: اندازه‌گیری ارتفاع واقعی سطرها ─── */}
      <table
        aria-hidden="true"
        style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: '11.5px', pointerEvents: 'none', zIndex: -1 }}
      >
        <colgroup>
          <col style={{ width: '4%' }} />
          <col style={{ width: '11%' }} />
          <col style={{ width: '32%' }} />
          <col style={{ width: '11%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '15%' }} />
          <col style={{ width: 'auto' }} />
        </colgroup>
        <tbody ref={measureRef}>
          {linesAdapted.map((adapted) => {
            const real = issue.items[issue.items.findIndex((it) => it.id === adapted.id)];
            return (
              <tr key={`m-mi-${adapted.id}`} data-measure-row>
                <td style={{ padding: '7px 8px', lineHeight: 1.5 }}>{toFa(adapted.line_no)}</td>
                <td style={{ padding: '7px 8px' }}>{real ? toFa(real.product_code) : DASH}</td>
                <td style={{ padding: '7px 8px', lineHeight: 1.5 }}>
                  <div>{real?.product_name || DASH}</div>
                  {real?.unit && <div>واحد: {real.unit}</div>}
                </td>
                <td style={{ padding: '7px 8px' }}>{formatNumber(adapted.quantity)}</td>
                <td style={{ padding: '7px 8px' }}>{formatNumber(adapted.unit_cost)}</td>
                <td style={{ padding: '7px 8px' }}>{formatNumber(adapted.total_cost)}</td>
                <td style={{ padding: '7px 8px', lineHeight: 1.5 }}>{real?.notes || DASH}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <style>{`
        @media screen {
          .mi-print-root { padding: 2rem; background: #f3f4f6; min-height: 100vh; }
          .mi-page-sheet { background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,0.08); margin: 0 auto 1.5rem; }
        }

        @media print {
          body * { visibility: hidden !important; }
          .mi-print-root, .mi-print-root * { visibility: visible !important; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 0; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .mi-print-root { position: absolute; inset: 0; background: #fff; padding: 0 !important; }
        }

        .mi-print-root {
          --ink: #1f2937; --ink2: #4b5563; --ink3: #9ca3af; --line: #e5e7eb;
          --line2: #f3f4f6; --accent: #b04135; --soft: #f7f9fc;
          direction: rtl; font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: var(--ink);
        }

        .mi-page-sheet {
          width: 210mm; height: 297mm; padding: 14mm 12mm 12mm; background: #fff;
          display: grid; grid-template-rows: auto auto 1fr auto auto;
          page-break-after: always; break-after: page;
          box-sizing: border-box; overflow: hidden;
        }
        .mi-page-sheet:last-child { page-break-after: auto; break-after: auto; }

        .mi-head { grid-row: 1; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
        .mi-brand { display: flex; align-items: center; gap: 10px; }
        .mi-logo { width: 42px; height: 42px; border-radius: 10px; background: var(--ink); color: #fff; display: grid; place-items: center; font-size: 20px; font-weight: 900; }
        .mi-brand-name { font-size: 16px; font-weight: 800; }
        .mi-brand-sub { font-size: 10px; color: var(--ink3); margin-top: 2px; font-weight: 500; }
        .mi-title { text-align: center; }
        .mi-title h1 { font-size: 19px; font-weight: 800; margin: 0; line-height: 1.1; color: var(--accent); }
        .mi-title .sub { font-size: 11px; color: var(--ink2); margin-top: 3px; font-weight: 600; }
        .mi-title .page-of { display: block; font-size: 10px; font-weight: 600; color: var(--ink3); margin-top: 3px; }
        .mi-status-pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: ${status.bg}; color: ${status.color}; margin-top: 4px; }
        .mi-corner { text-align: left; direction: ltr; }
        .mi-corner .lbl { font-size: 10px; color: var(--ink3); font-weight: 600; }
        .mi-corner .val { font-size: 16px; font-weight: 800; color: var(--accent); line-height: 1; margin-top: 3px; font-family: monospace; }

        .mi-top-extras { grid-row: 2; }
        .mi-meta { padding-top: 12px; display: grid; grid-template-columns: repeat(3, 1fr); }
        .mi-meta-cell { padding: 7px 12px; border-left: 1px solid var(--line); }
        .mi-meta-cell:last-child { border-left: none; padding-left: 0; }
        .mi-meta-cell:first-child { padding-right: 0; }
        .mi-meta-cell .k { font-size: 10px; color: var(--ink3); font-weight: 600; margin-bottom: 3px; }
        .mi-meta-cell .v { font-size: 12.5px; font-weight: 700; color: var(--ink); }

        .mi-context { margin-top: 12px; padding: 10px 14px; background: var(--soft); border-right: 4px solid var(--accent); border-radius: 6px; }
        .mi-context .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; margin-bottom: 4px; }
        .mi-context .v { font-size: 13px; font-weight: 700; color: var(--ink); }
        .mi-context .meta { font-size: 10.5px; color: var(--ink2); margin-top: 3px; }

        .mi-narration { margin-top: 10px; padding: 8px 0; display: flex; gap: 10px; align-items: baseline; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
        .mi-narration .k { font-size: 10.5px; color: var(--ink3); font-weight: 700; flex-shrink: 0; }
        .mi-narration .v { font-size: 11.5px; color: var(--ink); line-height: 1.6; }

        .mi-body { grid-row: 3; min-height: 0; overflow: hidden; padding-top: 12px; }

        .mi-table { width: 100%; border-collapse: collapse; font-size: 11px; }
        .mi-table tr { page-break-inside: avoid; break-inside: avoid; }
        .mi-table th { background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 10.5px; padding: 8px 6px; text-align: center; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); }
        .mi-table td { padding: 8px 6px; border-bottom: 1px solid var(--line2); vertical-align: middle; }
        .mi-table .num { text-align: center; color: var(--ink3); font-weight: 600; width: 32px; }
        .mi-table .code { text-align: center; color: var(--ink2); font-feature-settings: "tnum"; width: 78px; font-family: monospace; font-size: 10px; }
        .mi-table .prod { font-weight: 600; }
        .mi-table .prod .name { font-size: 11.5px; }
        .mi-table .prod .unit { font-size: 9.5px; color: var(--ink3); font-weight: 500; margin-top: 1px; }
        .mi-table .desc { color: var(--ink2); font-size: 10.5px; }
        .mi-table .qty { text-align: center; font-feature-settings: "tnum"; font-weight: 700; width: 70px; }
        .mi-table .amt { text-align: end; padding-left: 10px; font-feature-settings: "tnum"; width: 95px; }
        .mi-table .amt.dash { text-align: center; direction: rtl; padding-left: 6px; padding-right: 6px; }
        .mi-table .amt.total { font-weight: 700; }

        .mi-table .carry-from td { background: #fff7ed; border-top: 1px solid var(--ink2); border-bottom: 1px dashed var(--line); padding: 7px 6px; font-weight: 700; font-size: 10.5px; }
        .mi-table .carry-from .lbl { text-align: right; padding-right: 10px; color: var(--ink2); }
        .mi-table .page-subtotal td { background: var(--soft); border-top: 1px dashed var(--ink2); padding: 7px 6px; font-weight: 700; font-size: 10.5px; color: var(--ink2); }
        .mi-table .page-subtotal .lbl { text-align: right; padding-right: 10px; }
        .mi-table .carry-to td { background: #eff6ff; border-top: 1px dashed var(--line); border-bottom: 1px solid var(--ink2); padding: 7px 6px; font-weight: 800; font-size: 10.5px; }
        .mi-table .carry-to .lbl { text-align: right; padding-right: 10px; color: var(--ink2); }
        .mi-table .grand-total td { background: var(--soft); border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); padding: 9px 6px; font-weight: 800; font-size: 11.5px; }
        .mi-table .grand-total .lbl { text-align: right; padding-right: 10px; }

        .mi-cont-note { margin-top: 6px; text-align: center; font-size: 10px; color: var(--ink3); font-weight: 700; padding: 5px; border: 1px dashed var(--line); border-radius: 5px; }

        .mi-totals-summary { margin-top: 14px; padding: 10px 14px; background: var(--soft); border: 1px solid var(--line); border-radius: 6px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
        .mi-totals-summary .cell { text-align: center; }
        .mi-totals-summary .cell .k { font-size: 10px; color: var(--ink3); font-weight: 700; margin-bottom: 3px; }
        .mi-totals-summary .cell .v { font-size: 14px; font-weight: 800; color: var(--ink); font-feature-settings: "tnum"; }
        .mi-totals-summary .cell .v.accent { color: var(--accent); }

        .mi-bottom-block { grid-row: 4; padding-top: 8px; }
        .mi-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; padding-top: 14px; break-inside: avoid; page-break-inside: avoid; }
        .mi-sig { text-align: center; }
        .mi-sig .role { font-size: 11px; color: var(--ink2); font-weight: 700; margin-bottom: 50px; }
        .mi-sig .line { border-top: 1px solid var(--ink2); padding-top: 6px; font-size: 10px; color: var(--ink3); font-weight: 500; }

        .mi-foot-wrap { grid-row: 5; }
        .mi-foot { padding-top: 8px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: var(--ink3); font-weight: 500; }
        .mi-foot .left { display: flex; gap: 12px; }
        .mi-foot b { color: var(--ink2); font-weight: 700; }
      `}</style>

      <div className="no-print sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-6 py-3 flex items-center justify-between z-10">
        <Button variant="ghost" iconStart={<ArrowRight size={14} />} onClick={() => window.history.back()}>
          بازگشت
        </Button>
        <Button variant="primary" iconStart={<Printer size={14} />} onClick={() => window.print()}>
          چاپ مجدد
        </Button>
      </div>

      <div className="mi-print-root">
        {pages.map((page, pageIdx) => (
          <div className="mi-page-sheet" key={`mi-page-${page.startIndex}`}>
            <div className="mi-head">
              <div className="mi-brand">
                <div className="mi-logo">{tenantInitial}</div>
                <div>
                  <div className="mi-brand-name">{tenantName}</div>
                  <div className="mi-brand-sub">{tenantOfficialName}{identifiers ? ` · ${identifiers}` : ''}</div>
                </div>
              </div>
              <div className="mi-title">
                <h1>حواله مواد به تولید</h1>
                <div className="mi-status-pill">{status.label}</div>
                {totalPages > 1 && (
                  <div className="page-of">صفحه {toFa(pageIdx + 1)} از {toFa(totalPages)}</div>
                )}
              </div>
              <div className="mi-corner">
                <div className="lbl">شماره حواله</div>
                <div className="val">{issue.issue_no}</div>
              </div>
            </div>

            <div className="mi-top-extras">
              {page.isFirst && (
                <>
                  <div className="mi-meta">
                    <div className="mi-meta-cell">
                      <div className="k">تاریخ حواله</div>
                      <div className="v">{formatIsoJalali(issue.issue_date, DASH)}</div>
                    </div>
                    <div className="mi-meta-cell">
                      <div className="k">انبار خروج</div>
                      <div className="v">{issue.warehouse_name || DASH}</div>
                    </div>
                    <div className="mi-meta-cell">
                      <div className="k">شماره دستور تولید</div>
                      <div className="v">{issue.order_no || DASH}</div>
                    </div>
                  </div>

                  <div className="mi-context">
                    <div className="k">برای دستور تولید</div>
                    <div className="v">{issue.order_no}</div>
                  </div>

                  {issue.notes && (
                    <div className="mi-narration">
                      <span className="k">شرح:</span>
                      <span className="v">{issue.notes}</span>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mi-body">
              <table className="mi-table">
                <colgroup>
                  <col style={{ width: '4%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '32%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '14%' }} />
                  <col style={{ width: '15%' }} />
                  <col style={{ width: 'auto' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>ردیف</th>
                    <th>کد ماده</th>
                    <th style={{ textAlign: 'right' }}>نام ماده اولیه</th>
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
                      <td className="amt">—</td>
                      <td className={page.carryFromPrev.totalCost > 0 ? "amt total" : "amt total dash"}>{page.carryFromPrev.totalCost > 0 ? formatNumber(page.carryFromPrev.totalCost) : DASH}</td>
                      <td></td>
                    </tr>
                  )}

                  {page.rows.map((adapted, idx) => {
                    const real = issue.items[issue.items.findIndex((it) => it.id === adapted.id)];
                    return (
                      <tr key={adapted.id}>
                        <td className="num">{toFa(idx + 1 + page.startIndex)}</td>
                        <td className="code">{toFa(real.product_code) || DASH}</td>
                        <td className="prod">
                          <div className="name">{real.product_name || DASH}</div>
                          {real.unit && <div className="unit">واحد: {real.unit}</div>}
                        </td>
                        <td className="qty">{formatNumber(real.quantity)}</td>
                        <td className={Number(real.unit_cost) > 0 ? "amt" : "amt dash"}>{Number(real.unit_cost) > 0 ? formatNumber(real.unit_cost) : DASH}</td>
                        <td className={Number(real.total_cost) > 0 ? "amt total" : "amt total dash"}>{Number(real.total_cost) > 0 ? formatNumber(real.total_cost) : DASH}</td>
                        <td className="desc">{real.notes || DASH}</td>
                      </tr>
                    );
                  })}

                  {!page.isLast && (
                    <>
                      <tr className="page-subtotal">
                        <td colSpan={3} className="lbl">جمع این صفحه</td>
                        <td className="qty">{formatNumber(page.pageTotals.quantity)}</td>
                        <td className="amt">—</td>
                        <td className={page.pageTotals.totalCost > 0 ? "amt total" : "amt total dash"}>{page.pageTotals.totalCost > 0 ? formatNumber(page.pageTotals.totalCost) : DASH}</td>
                        <td></td>
                      </tr>
                      <tr className="carry-to">
                        <td colSpan={3} className="lbl">نقل به صفحه بعد</td>
                        <td className="qty">{formatNumber(page.carryToNext.quantity)}</td>
                        <td className="amt">—</td>
                        <td className={page.carryToNext.totalCost > 0 ? "amt total" : "amt total dash"}>{page.carryToNext.totalCost > 0 ? formatNumber(page.carryToNext.totalCost) : DASH}</td>
                        <td></td>
                      </tr>
                    </>
                  )}

                  {page.isLast && (
                    <tr className="grand-total">
                      <td colSpan={3} className="lbl">جمع کل ({toFa(issue.items.length)} ردیف)</td>
                      <td className="qty">{formatNumber(page.carryToNext.quantity)}</td>
                      <td className="amt">—</td>
                      <td className={page.carryToNext.totalCost > 0 ? "amt total" : "amt total dash"}>{page.carryToNext.totalCost > 0 ? formatNumber(page.carryToNext.totalCost) : DASH}</td>
                      <td></td>
                    </tr>
                  )}
                </tbody>
              </table>

              {!page.isLast && <div className="mi-cont-note">ادامه دارد ←</div>}

              {page.isLast && (
                <div className="mi-totals-summary">
                  <div className="cell">
                    <div className="k">تعداد اقلام</div>
                    <div className="v">{toFa(issue.items.length)} ردیف</div>
                  </div>
                  <div className="cell">
                    <div className="k">ارزش کل حواله</div>
                    <div className="v accent">{formatNumber(issue.total_cost)} ریال</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mi-bottom-block">
              {page.isLast && (
                <div className="mi-signatures">
                  <div className="mi-sig">
                    <div className="role">تحویل‌گیرنده (تولید)</div>
                    <div className="line">امضاء و تاریخ</div>
                  </div>
                  <div className="mi-sig">
                    <div className="role">انباردار</div>
                    <div className="line">امضاء و تاریخ</div>
                  </div>
                  <div className="mi-sig">
                    <div className="role">مدیر تولید</div>
                    <div className="line">امضاء و تاریخ</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mi-foot-wrap">
              <div className="mi-foot">
                <div className="left">
                  <span><b>شماره حواله:</b> {issue.issue_no}</span>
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
