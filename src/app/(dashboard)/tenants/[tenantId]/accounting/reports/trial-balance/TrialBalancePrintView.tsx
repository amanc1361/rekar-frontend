'use client';

import { useMemo, useEffect, useRef, type CSSProperties } from 'react';
import { formatDateTime, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type {
  FiscalYearAccounting, Tenant, TrialBalanceReport, TrialBalanceRow, User,
} from '@/types/api';
import {
  getTrialBalanceReportTotals,
  buildTrialBalancePrintItems,
  buildTrialBalancePagesFromItemRanges,
  type TrialBalanceNumericTotals,
  type TrialBalancePrintItem,
} from './trialBalancePrint';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';

type Props = {
  report: TrialBalanceReport;
  columns: 2 | 4 | 6;
  filter: ReportFilterValue;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
  printDateTime: string;
  level: number;
};

const DASH = '—';
const LANDSCAPE_BODY_HEIGHT_PX = 590;
const LANDSCAPE_LAST_BODY_HEIGHT_PX = 500;
const PORTRAIT_BODY_HEIGHT_PX = 860;
const PORTRAIT_LAST_BODY_HEIGHT_PX = 760;
const CONTINUATION_ROWS_HEIGHT_PX = 80;
const KOL_LANDSCAPE_BODY_HEIGHT_PX = 500;
const KOL_LANDSCAPE_LAST_BODY_HEIGHT_PX = 440;
const KOL_PORTRAIT_BODY_HEIGHT_PX = 760;
const KOL_PORTRAIT_LAST_BODY_HEIGHT_PX = 700;
const MOIN_LANDSCAPE_LAST_BODY_HEIGHT_PX = 450;
const MOIN_PORTRAIT_LAST_BODY_HEIGHT_PX = 700;

const measureTableStyle: CSSProperties = {
  position: 'fixed',
  top: 0,
  left: '-99999px',
  borderCollapse: 'collapse',
  tableLayout: 'fixed',
  fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
  fontSize: '9.5px',
  pointerEvents: 'none',
  zIndex: -1,
};

const measureCodeCellStyle: CSSProperties = {
  width: 48,
  padding: '8px 5px',
  lineHeight: 1.5,
  fontWeight: 800,
  boxSizing: 'border-box',
};

const measureAccountCellStyle: CSSProperties = {
  width: 112,
  padding: '8px 5px',
  lineHeight: 1.5,
  fontWeight: 650,
  whiteSpace: 'normal',
  boxSizing: 'border-box',
};

const measureAmountCellStyle: CSSProperties = {
  padding: '8px 10px',
  lineHeight: 1.5,
  fontWeight: 800,
  boxSizing: 'border-box',
};

const measureGroupCellStyle: CSSProperties = {
  padding: '10px 6px 7px',
  fontWeight: 900,
  lineHeight: 1.5,
  boxSizing: 'border-box',
};
function amount(value: string | number): string {
  return Number(value) > 0 ? formatNumber(value) : DASH;
}

function amountClass(value: string | number, side: 'debit' | 'credit'): string {
  return Number(value) > 0 ? `amount ${side}` : `amount ${side} amount-empty`;
}

function totalAmount(value: number): string {
  return formatNumber(value);
}

function statusLabel(includeNonFinal: boolean): string {
  return includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد دائم';
}

function levelLabel(level: number): string {
  if (level === 1) return 'کل';
  if (level === 2) return 'معین';
  return 'تفصیلی';
}

function formatReportDate(isoDate: string): string {
  return formatIsoJalali(isoDate, DASH);
}

function PrintNumberCells({ totals, columns }: { totals: TrialBalanceNumericTotals; columns: 2 | 4 | 6 }) {
  return (
    <>
      {columns >= 6 && (
        <>
          <td className="amount debit">{totalAmount(totals.openingDebit)}</td>
          <td className="amount credit">{totalAmount(totals.openingCredit)}</td>
        </>
      )}
      {columns >= 4 && (
        <>
          <td className="amount debit">{totalAmount(totals.periodDebit)}</td>
          <td className="amount credit">{totalAmount(totals.periodCredit)}</td>
        </>
      )}
      <td className="amount debit">{totalAmount(totals.closingDebit)}</td>
      <td className="amount credit">{totalAmount(totals.closingCredit)}</td>
    </>
  );
}

function RowNumberCells({ row, columns }: { row: TrialBalanceRow; columns: 2 | 4 | 6 }) {
  return (
    <>
      {columns >= 6 && (
        <>
          <td className={amountClass(row.opening_debit, 'debit')}>{amount(row.opening_debit)}</td>
          <td className={amountClass(row.opening_credit, 'credit')}>{amount(row.opening_credit)}</td>
        </>
      )}
      {columns >= 4 && (
        <>
          <td className={amountClass(row.period_debit, 'debit')}>{amount(row.period_debit)}</td>
          <td className={amountClass(row.period_credit, 'credit')}>{amount(row.period_credit)}</td>
        </>
      )}
      <td className={amountClass(row.closing_debit, 'debit')}>{amount(row.closing_debit)}</td>
      <td className={amountClass(row.closing_credit, 'credit')}>{amount(row.closing_credit)}</td>
    </>
  );
}

function TrialBalancePrintTable({
  items, carryForward, showCarryForward, showFinalTotal, finalTotals,
  pageTotals, carryToNext, showPageSubtotal, columns,
}: {
  items: TrialBalancePrintItem[];
  carryForward: TrialBalanceNumericTotals;
  showCarryForward: boolean;
  showFinalTotal: boolean;
  finalTotals: TrialBalanceNumericTotals;
  pageTotals: TrialBalanceNumericTotals;
  carryToNext: TrialBalanceNumericTotals;
  showPageSubtotal: boolean;
  columns: 2 | 4 | 6;
}) {
  return (
    <table className="trial-print-table">
      <thead>
        <tr>
          <th rowSpan={2} className="code">کد</th>
          <th rowSpan={2} className="account">نام حساب</th>
          {columns >= 6 && <th colSpan={2}>افتتاحیه</th>}
          {columns >= 4 && <th colSpan={2}>گردش دوره</th>}
          <th colSpan={2}>مانده</th>
        </tr>
        <tr>
          {columns >= 6 && <><th>بدهکار</th><th>بستانکار</th></>}
          {columns >= 4 && <><th>بدهکار</th><th>بستانکار</th></>}
          <th>بدهکار</th>
          <th>بستانکار</th>
        </tr>
      </thead>
      <tbody>
        {showCarryForward && (
          <tr className="carry-row">
            <td colSpan={2}>نقل از صفحه قبل</td>
            <PrintNumberCells totals={carryForward} columns={columns} />
          </tr>
        )}

        {items.length === 0 ? (
          <tr>
            <td colSpan={columns + 2} className="empty">حسابی با گردش پیدا نشد</td>
          </tr>
        ) : items.map((item, itemIndex) => {
          if (item.kind === 'group') {
            return (
              <tr key={`group-${item.key}-${itemIndex}`} className="group-row">
                <td colSpan={columns + 2}>{item.label}</td>
              </tr>
            );
          }

          return (
            <tr key={item.row.account_id}>
              <td className="code">{toFa(item.row.account_code)}</td>
              <td className="account">{item.row.account_name}</td>
              <RowNumberCells row={item.row} columns={columns} />
            </tr>
          );
        })}

        {showPageSubtotal && (
          <>
            <tr className="page-subtotal">
              <td colSpan={2}>جمع این صفحه</td>
              <PrintNumberCells totals={pageTotals} columns={columns} />
            </tr>
            <tr className="carry-to">
              <td colSpan={2}>نقل به صفحه بعد</td>
              <PrintNumberCells totals={carryToNext} columns={columns} />
            </tr>
          </>
        )}

        {showFinalTotal && (
          <tr className="total-row">
            <td colSpan={2}>جمع کل</td>
            <PrintNumberCells totals={finalTotals} columns={columns} />
          </tr>
        )}
      </tbody>
    </table>
  );
}

function TrialBalanceMeasureRows({ items, columns }: { items: TrialBalancePrintItem[]; columns: 2 | 4 | 6 }) {
  return (
    <>
      {items.map((it, i) => {
        if (it.kind === 'group') {
          return (
            <tr key={`m-tb-group-${it.key}-${i}`} data-measure-row data-keep-with-next>
              <td colSpan={columns + 2} style={measureGroupCellStyle}>{it.label}</td>
            </tr>
          );
        }

        return (
          <tr key={`m-tb-row-${it.row.account_id}-${i}`} data-measure-row>
            <td style={measureCodeCellStyle}>{toFa(it.row.account_code)}</td>
            <td style={measureAccountCellStyle}>{it.row.account_name}</td>
            {columns >= 6 && <><td style={measureAmountCellStyle}>{amount(it.row.opening_debit)}</td><td style={measureAmountCellStyle}>{amount(it.row.opening_credit)}</td></>}
            {columns >= 4 && <><td style={measureAmountCellStyle}>{amount(it.row.period_debit)}</td><td style={measureAmountCellStyle}>{amount(it.row.period_credit)}</td></>}
            <td style={measureAmountCellStyle}>{amount(it.row.closing_debit)}</td>
            <td style={measureAmountCellStyle}>{amount(it.row.closing_credit)}</td>
          </tr>
        );
      })}
    </>
  );
}

export function TrialBalancePrintView({
  report, columns, filter, fiscalYears, tenant, user, printDateTime, level,
}: Props) {
  const tbItems = useMemo(() => buildTrialBalancePrintItems(report.rows), [report.rows]);
  const landscapeFirstBodyHeight =
    level === 1 ? KOL_LANDSCAPE_BODY_HEIGHT_PX : LANDSCAPE_BODY_HEIGHT_PX;
  const landscapeMiddleBodyHeight =
    level === 1
      ? KOL_LANDSCAPE_BODY_HEIGHT_PX
      : LANDSCAPE_BODY_HEIGHT_PX;
  const landscapeLastBodyHeight =
    level === 1
      ? KOL_LANDSCAPE_LAST_BODY_HEIGHT_PX
      : level === 2
        ? MOIN_LANDSCAPE_LAST_BODY_HEIGHT_PX
        : LANDSCAPE_LAST_BODY_HEIGHT_PX;
  const portraitFirstBodyHeight =
    level === 1 ? KOL_PORTRAIT_BODY_HEIGHT_PX : PORTRAIT_BODY_HEIGHT_PX;
  const portraitMiddleBodyHeight =
    level === 1
      ? KOL_PORTRAIT_BODY_HEIGHT_PX
      : PORTRAIT_BODY_HEIGHT_PX;
  const portraitLastBodyHeight =
    level === 1
      ? KOL_PORTRAIT_LAST_BODY_HEIGHT_PX
      : level === 2
        ? MOIN_PORTRAIT_LAST_BODY_HEIGHT_PX
        : PORTRAIT_LAST_BODY_HEIGHT_PX;
  const { measureRef: measureRefLandscape, pages: landscapeRanges, ready: landscapeReady } = useMeasuredPagination(tbItems.length, {
    firstBodyHeight: landscapeFirstBodyHeight,
    middleBodyHeight: landscapeMiddleBodyHeight,
    lastBodyHeight: landscapeLastBodyHeight,
    carryRowHeight: 30,
    footerRowsHeight: CONTINUATION_ROWS_HEIGHT_PX,
    rebalanceLastTwoPages: level !== 2,
  });
  const { measureRef: measureRefPortrait, pages: portraitRanges, ready: portraitReady } = useMeasuredPagination(tbItems.length, {
    firstBodyHeight: portraitFirstBodyHeight,
    middleBodyHeight: portraitMiddleBodyHeight,
    lastBodyHeight: portraitLastBodyHeight,
    carryRowHeight: 30,
    footerRowsHeight: CONTINUATION_ROWS_HEIGHT_PX,
    rebalanceLastTwoPages: level !== 2,
  });
  const landscapePages = useMemo(() => buildTrialBalancePagesFromItemRanges(tbItems, landscapeRanges), [tbItems, landscapeRanges]);
  const portraitPages = useMemo(() => buildTrialBalancePagesFromItemRanges(tbItems, portraitRanges), [tbItems, portraitRanges]);
  const pages = landscapePages;

  const printRequested = useRef(false);
  useEffect(() => {
    const onReq = () => { printRequested.current = true; tryPrint(); };
    const tryPrint = () => {
      if (printRequested.current && landscapeReady && portraitReady) {
        printRequested.current = false;
        window.setTimeout(() => window.print(), 60);
      }
    };
    window.addEventListener('rekar:print-request', onReq);
    tryPrint();
    return () => window.removeEventListener('rekar:print-request', onReq);
  }, [landscapeReady, portraitReady]);
  const totals = useMemo(() => getTrialBalanceReportTotals(report), [report]);
  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === filter.fiscalYearId) ?? null;
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean);
  const fromDate = filter.fromDate || selectedFiscalYear?.start_date || '';
  const toDate = filter.toDate || selectedFiscalYear?.end_date || '';
  const printedAt = printDateTime || formatDateTime(new Date());
  const renderPortraitPages = (pagesToRender: typeof portraitPages) => pagesToRender.map((page, index) => (
    <div className="trial-print-page" key={`trial-print-page-portrait-${index + 1}`}>
      <div className="trial-print-meta">
        <span>سطح تراز: {levelLabel(level)}</span>
        <span>دوره مالی: {selectedFiscalYear?.name ?? DASH}</span>
        <span>وضعیت: <span className={report.is_balanced ? 'trial-print-pill' : 'trial-print-pill warn'}>{report.is_balanced ? 'تراز' : 'نامتوازن'}</span></span>
        <span>{statusLabel(filter.includeNonFinal)}</span>
      </div>

      <TrialBalancePrintTable
        items={page.items}
        carryForward={page.carryForward}
        pageTotals={page.pageTotals}
        carryToNext={page.carryToNext}
        showCarryForward={index > 0}
        showPageSubtotal={index < pagesToRender.length - 1}
        showFinalTotal={index === pagesToRender.length - 1 && report.rows.length > 0}
        finalTotals={totals}
        columns={columns}
      />

      <div className="trial-print-spacer" />

      <footer className="trial-print-footer">
        <span>صفحه {toFa(index + 1)} از {toFa(pagesToRender.length)}</span>
        <span><b>کاربر:</b> {user?.full_name?.trim() || DASH}</span>
        <span><b>چاپ:</b> {toFa(printedAt)}</span>
      </footer>
    </div>
  ));

  return (
    <>
      <table
        aria-hidden="true"
        style={{ ...measureTableStyle, width: '273mm' }}
      >
        <colgroup>
          <col style={{ width: 48 }} />
          <col style={{ width: 112 }} />
          {Array.from({ length: columns }, (_, index) => <col key={index} />)}
        </colgroup>
        <tbody ref={measureRefLandscape}>
          <TrialBalanceMeasureRows items={tbItems} columns={columns} />
        </tbody>
      </table>

      <table
        aria-hidden="true"
        style={{ ...measureTableStyle, width: '186mm' }}
      >
        <colgroup>
          <col style={{ width: 48 }} />
          <col style={{ width: 112 }} />
          {Array.from({ length: columns }, (_, index) => <col key={index} />)}
        </colgroup>
        <tbody ref={measureRefPortrait}>
          <TrialBalanceMeasureRows items={tbItems} columns={columns} />
        </tbody>
      </table>

    <section className="trial-balance-print" aria-hidden="true">
      <style>{`
        .trial-balance-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .trial-balance-print, .trial-balance-print * { visibility: visible !important; }

          @page { size: auto; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .trial-balance-print {
            --ink: #111827;
            --ink-2: #374151;
            --ink-3: #374151;
            --line: #d8dee8;
            --line-soft: #eef2f7;
            --soft: #f8fafc;
            --accent: #214f9d;
            --debit: #214f9d;
            --credit: #087f5b;
            display: block !important;
            position: absolute;
            inset: 0;
            direction: rtl;
            color: var(--ink);
            background: #fff;
            font-family: Vazirmatn, Vazir, Tahoma, Arial, sans-serif;
          }

          .trial-print-page {
            width: 100%;
            min-height: 210mm;
            height: 210mm;
            overflow: hidden;
            padding: 10mm 12mm 7mm;
            background: #fff;
            display: flex;
            flex-direction: column;
            position: relative;
            box-sizing: border-box;
            page-break-after: always;
            break-after: page;
          }
          .trial-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .trial-print-set {
            display: none;
          }

          .trial-print-set--landscape {
            display: block;
          }

          @media print and (orientation: portrait) {
            .trial-balance-print > .trial-print-page {
              display: none;
            }

            .trial-print-set--landscape {
              display: none;
            }

            .trial-print-set--portrait {
              display: block;
            }

            .trial-print-set--portrait .trial-print-page {
              min-height: 297mm;
              height: 297mm;
              padding-top: 18mm;
              padding-bottom: 7mm;
            }

            .trial-print-set--portrait .trial-print-meta {
              display: flex;
              justify-content: flex-end;
              gap: 14px;
              padding: 0 0 8px;
              font-size: 10px;
              line-height: 1.6;
              white-space: nowrap;
            }

            .trial-print-set--portrait .trial-print-spacer {
              flex-basis: 6mm;
            }

            .trial-print-set--portrait .trial-print-footer {
              margin-top: 0;
            }

            .trial-print-set--portrait .trial-print-table .amount {
              font-size: 9.1px;
            }
          }

          .trial-print-header {
            display: none !important;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 14px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--line);
          }

          .trial-print-brand {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .trial-print-logo {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            display: grid;
            place-items: center;
            background: var(--ink);
            color: #fff;
            font-size: 19px;
            font-weight: 900;
          }

          .trial-print-company {
            font-size: 13px;
            font-weight: 900;
            color: var(--ink);
            line-height: 1.5;
          }

          .trial-print-sub {
            font-size: 9.5px;
            color: var(--ink);
            font-weight: 600;
            margin-top: 1px;
          }

          .trial-print-title {
            text-align: center;
          }

          .trial-print-title h2 {
            margin: 0;
            font-size: 20px;
            line-height: 1.15;
            font-weight: 900;
            color: var(--ink);
          }

          .trial-print-period {
            text-align: left;
            direction: rtl;
          }

          .trial-print-period .label {
            font-size: 9px;
            color: var(--ink);
            font-weight: 800;
          }

          .trial-print-period .value {
            margin-top: 4px;
            font-size: 12px;
            font-weight: 900;
            color: var(--ink);
          }

          .trial-print-meta {
            margin-top: 0;
            padding: 7px 0;
            display: flex;
            justify-content: flex-end;
            gap: 14px;
            border-bottom: 1px solid var(--line-soft);
            color: var(--ink);
            font-size: 10px;
            font-weight: 700;
          }

          .trial-print-pill {
            display: inline-flex;
            align-items: center;
            min-height: 18px;
            padding: 1px 9px;
            border-radius: 999px;
            background: #dcfce7;
            color: #15803d;
            font-size: 10px;
            font-weight: 900;
          }

          .trial-print-pill.warn {
            background: #fee2e2;
            color: #b91c1c;
          }

          .trial-print-table {
            width: 100% !important;
            margin: 10px 0 0 !important;
            border-collapse: collapse !important;
            table-layout: fixed !important;
            font-size: 9.5px !important;
            page-break-inside: avoid !important;
          }

          .trial-print-table th {
            padding: 7px 5px !important;
            text-align: center;
            background: var(--soft) !important;
            border: 0 !important;
            border-top: 1px solid var(--ink) !important;
            border-bottom: 1px solid var(--ink) !important;
            color: var(--ink) !important;
            font-size: 9.5px !important;
            font-weight: 900 !important;
            line-height: 1.5 !important;
          }

          .trial-print-table th.code,
          .trial-print-table td.code {
            width: 48px;
            text-align: center;
            color: var(--ink-2);
            font-weight: 800;
            white-space: nowrap !important;
            word-break: normal !important;
          }

          .trial-print-table th.account,
          .trial-print-table td.account {
            width: 112px;
            text-align: right;
          }
          .trial-print-table td {
            padding: 6px 5px !important;
            border: 0 !important;
            border-bottom: 1px solid var(--line-soft) !important;
            background: #fff !important;
            vertical-align: middle;
            color: var(--ink) !important;
            font-size: 9.5px !important;
            font-weight: 650 !important;
            line-height: 1.5 !important;
            white-space: normal !important;
            word-break: normal !important;
            overflow-wrap: break-word !important;
            box-sizing: border-box;
          }

          .trial-print-table tbody tr:nth-child(even):not(.group-row):not(.total-row):not(.carry-row) td {
            background: #fbfcfe !important;
          }

          .trial-print-table .amount {
            padding-right: 10px !important;
            padding-left: 10px !important;
            text-align: left;
            direction: ltr;
            font-size: 10.2px !important;
            font-weight: 800 !important;
            font-feature-settings: "tnum";
            white-space: nowrap !important;
            word-break: normal !important;
            overflow-wrap: normal !important;
          }

          .trial-print-table .amount-empty {
            text-align: center !important;
          }

          .trial-print-table .debit { color: var(--debit) !important; }
          .trial-print-table .credit { color: var(--credit) !important; }

          .trial-print-table .group-row td {
            padding: 8px 6px 5px;
            border-bottom: 1px solid var(--line) !important;
            color: var(--ink) !important;
            background: #fff !important;
            font-size: 10px !important;
            font-weight: 900 !important;
          }

          .trial-print-table .group-row td::before {
            content: "";
            display: inline-block;
            width: 3px;
            height: 12px;
            margin-left: 6px;
            vertical-align: -2px;
            border-radius: 2px;
            background: var(--accent);
          }

          .trial-print-table .carry-row td {
            background: #fff7ed !important;
            border-top: 1px solid var(--ink-2) !important;
            border-bottom: 1px dashed var(--line) !important;
            font-weight: 900 !important;
          }

          .trial-print-table .page-subtotal td {
            background: #f8fafc !important;
            border-top: 1px dashed var(--ink-2) !important;
            font-weight: 800 !important;
            font-size: 9.4px !important;
            color: var(--ink) !important;
          }

          .trial-print-table .carry-to td {
            background: #eff6ff !important;
            border-top: 1px dashed var(--line) !important;
            border-bottom: 1px solid var(--ink-2) !important;
            font-weight: 900 !important;
            font-size: 9.8px !important;
          }

          .trial-print-table .total-row td {
            background: #f8fafc !important;
            border-top: 1px solid var(--ink) !important;
            border-bottom: 1px solid var(--ink) !important;
            color: var(--ink) !important;
            font-size: 10px !important;
            font-weight: 950 !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .trial-print-table .empty {
            padding: 18px;
            text-align: center;
            color: var(--ink-3);
          }

          .trial-print-spacer {
            flex: 1 1 6mm;
            min-height: 6mm;
          }

          .trial-print-footer {
            flex: 0 0 auto;
            position: static;
            margin-top: 0;
            padding-top: 8px;
            border-top: 1px solid var(--ink-2);
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: var(--ink);
            font-size: 9px;
            font-weight: 700;
          }

          .trial-print-footer b {
            color: var(--ink-2);
            font-weight: 900;
          }
        }
      `}</style>

      {pages.map((page, index) => (
        <div className="trial-print-page" key={`trial-print-page-${index + 1}`}>
          <div className="trial-print-header">
            <div className="trial-print-brand">
              <div className="trial-print-logo">{tenantInitial}</div>
              <div>
                <div className="trial-print-company">{tenantName}</div>
                <div className="trial-print-sub">
                  {tenantOfficialName}
                  {identifiers.length > 0 ? ` · ${identifiers.join(' · ')}` : ''}
                </div>
              </div>
            </div>

            <div className="trial-print-title">
              <h2>تراز آزمایشی</h2>
            </div>

            <div className="trial-print-period">
              <div className="label">دوره گزارش</div>
              <div className="value">
                {fromDate || toDate
                  ? `${formatReportDate(fromDate)} تا ${formatReportDate(toDate)}`
                  : DASH}
              </div>
            </div>
          </div>

          <div className="trial-print-meta">
            <span>سطح تراز: {levelLabel(level)}</span>
            <span>دوره مالی: {selectedFiscalYear?.name ?? DASH}</span>
            <span>وضعیت: <span className={report.is_balanced ? 'trial-print-pill' : 'trial-print-pill warn'}>{report.is_balanced ? 'تراز' : 'نامتوازن'}</span></span>
            <span>{statusLabel(filter.includeNonFinal)}</span>
          </div>

          <TrialBalancePrintTable
            items={page.items}
            carryForward={page.carryForward}
            pageTotals={page.pageTotals}
            carryToNext={page.carryToNext}
            showCarryForward={index > 0}
            showPageSubtotal={index < pages.length - 1}
            showFinalTotal={index === pages.length - 1 && report.rows.length > 0}
            finalTotals={totals}
            columns={columns}
          />

          <div className="trial-print-spacer" />

          <footer className="trial-print-footer">
            <span>صفحه {toFa(index + 1)} از {toFa(pages.length)}</span>
            <span><b>کاربر:</b> {user?.full_name?.trim() || DASH}</span>
            <span><b>چاپ:</b> {toFa(printedAt)}</span>
          </footer>
        </div>
      ))}
      <div className="trial-print-set trial-print-set--portrait">
        {renderPortraitPages(portraitPages)}
      </div>
    </section>
    </>
  );
}
