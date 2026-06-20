'use client';

import { useMemo, useEffect, useRef } from 'react';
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
  filter: ReportFilterValue;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
  printDateTime: string;
};

const DASH = '—';

function amount(value: string | number): string {
  return Number(value) > 0 ? formatNumber(value) : DASH;
}

function totalAmount(value: number): string {
  return formatNumber(value);
}

function statusLabel(includeNonFinal: boolean): string {
  return includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد قطعی';
}

function formatReportDate(isoDate: string): string {
  return formatIsoJalali(isoDate, DASH);
}

function PrintNumberCells({ totals }: { totals: TrialBalanceNumericTotals }) {
  return (
    <>
      <td className="amount debit">{totalAmount(totals.openingDebit)}</td>
      <td className="amount credit">{totalAmount(totals.openingCredit)}</td>
      <td className="amount debit">{totalAmount(totals.periodDebit)}</td>
      <td className="amount credit">{totalAmount(totals.periodCredit)}</td>
      <td className="amount debit">{totalAmount(totals.closingDebit)}</td>
      <td className="amount credit">{totalAmount(totals.closingCredit)}</td>
    </>
  );
}

function RowNumberCells({ row }: { row: TrialBalanceRow }) {
  return (
    <>
      <td className="amount debit">{amount(row.opening_debit)}</td>
      <td className="amount credit">{amount(row.opening_credit)}</td>
      <td className="amount debit">{amount(row.period_debit)}</td>
      <td className="amount credit">{amount(row.period_credit)}</td>
      <td className="amount debit">{amount(row.closing_debit)}</td>
      <td className="amount credit">{amount(row.closing_credit)}</td>
    </>
  );
}

function TrialBalancePrintTable({
  items, carryForward, showCarryForward, showFinalTotal, finalTotals,
  pageTotals, carryToNext, showPageSubtotal,
}: {
  items: TrialBalancePrintItem[];
  carryForward: TrialBalanceNumericTotals;
  showCarryForward: boolean;
  showFinalTotal: boolean;
  finalTotals: TrialBalanceNumericTotals;
  pageTotals: TrialBalanceNumericTotals;
  carryToNext: TrialBalanceNumericTotals;
  showPageSubtotal: boolean;
}) {
  return (
    <table className="trial-print-table">
      <thead>
        <tr>
          <th rowSpan={2} className="code">کد</th>
          <th rowSpan={2} className="account">نام حساب</th>
          <th colSpan={2}>افتتاحیه</th>
          <th colSpan={2}>گردش دوره</th>
          <th colSpan={2}>مانده</th>
        </tr>
        <tr>
          <th>بدهکار</th>
          <th>بستانکار</th>
          <th>بدهکار</th>
          <th>بستانکار</th>
          <th>بدهکار</th>
          <th>بستانکار</th>
        </tr>
      </thead>
      <tbody>
        {showCarryForward && (
          <tr className="carry-row">
            <td colSpan={2}>نقل از صفحه قبل</td>
            <PrintNumberCells totals={carryForward} />
          </tr>
        )}

        {items.length === 0 ? (
          <tr>
            <td colSpan={8} className="empty">حسابی با گردش پیدا نشد</td>
          </tr>
        ) : items.map((item, itemIndex) => {
          if (item.kind === 'group') {
            return (
              <tr key={`group-${item.key}-${itemIndex}`} className="group-row">
                <td colSpan={8}>{item.label}</td>
              </tr>
            );
          }

          return (
            <tr key={item.row.account_id}>
              <td className="code">{toFa(item.row.account_code)}</td>
              <td className="account">{item.row.account_name}</td>
              <RowNumberCells row={item.row} />
            </tr>
          );
        })}

        {showPageSubtotal && (
          <>
            <tr className="page-subtotal">
              <td colSpan={2}>جمع این صفحه</td>
              <PrintNumberCells totals={pageTotals} />
            </tr>
            <tr className="carry-to">
              <td colSpan={2}>نقل به صفحه بعد</td>
              <PrintNumberCells totals={carryToNext} />
            </tr>
          </>
        )}

        {showFinalTotal && (
          <tr className="total-row">
            <td colSpan={2}>جمع کل</td>
            <PrintNumberCells totals={finalTotals} />
          </tr>
        )}
      </tbody>
    </table>
  );
}

export function TrialBalancePrintView({
  report, filter, fiscalYears, tenant, user, printDateTime,
}: Props) {
  const tbItems = useMemo(() => buildTrialBalancePrintItems(report.rows), [report.rows]);
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(tbItems.length, {
    firstBodyHeight: 700,
    middleBodyHeight: 960,
    lastBodyHeight: 600,
    carryRowHeight: 26,
    footerRowsHeight: 52,
  });
  const pages = useMemo(() => buildTrialBalancePagesFromItemRanges(tbItems, ranges), [tbItems, ranges]);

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

  return (
    <>
      <table
        aria-hidden="true"
        style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: '9.4px', pointerEvents: 'none', zIndex: -1 }}
      >
        <tbody ref={measureRef}>
          {tbItems.map((it, i) => (
            <tr key={`m-tb-${i}`} data-measure-row>
              <td style={it.kind === 'group'
                ? { padding: '8px 8px', fontWeight: 800, lineHeight: 1.5 }
                : { padding: '6px 8px', lineHeight: 1.5 }}>
                {it.kind === 'group' ? it.label : `${toFa(it.row.account_code)} ${it.row.account_name}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    <section className="trial-balance-print" aria-hidden="true">
      <style>{`
        .trial-balance-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .trial-balance-print, .trial-balance-print * { visibility: visible !important; }

          @page { size: A4 portrait; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .trial-balance-print {
            --ink: #111827;
            --ink-2: #374151;
            --ink-3: #94a3b8;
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
            width: 210mm;
            min-height: 297mm;
            height: 297mm;
            overflow: hidden;
            padding: 12mm 12mm 10mm;
            background: #fff;
            display: flex;
            flex-direction: column;
            page-break-after: always;
            break-after: page;
          }

          .trial-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .trial-print-header {
            display: grid;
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
            color: var(--ink-3);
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
            color: var(--ink-3);
            font-weight: 800;
          }

          .trial-print-period .value {
            margin-top: 4px;
            font-size: 12px;
            font-weight: 900;
            color: var(--ink);
          }

          .trial-print-meta {
            margin-top: 10px;
            padding: 7px 0;
            display: flex;
            justify-content: flex-end;
            gap: 14px;
            border-bottom: 1px solid var(--line-soft);
            color: var(--ink-2);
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
            width: 100%;
            margin-top: 10px;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9.5px;
          }

          .trial-print-table th {
            padding: 7px 5px;
            text-align: center;
            background: var(--soft);
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            color: var(--ink-2);
            font-weight: 900;
          }

          .trial-print-table th.code,
          .trial-print-table td.code {
            width: 58px;
            text-align: center;
            color: var(--ink-2);
            font-weight: 800;
          }

          .trial-print-table th.account,
          .trial-print-table td.account {
            width: 130px;
            text-align: right;
          }

          .trial-print-table td {
            padding: 6px 5px;
            border-bottom: 1px solid var(--line-soft);
            vertical-align: middle;
            color: var(--ink);
            font-weight: 650;
          }

          .trial-print-table tbody tr:nth-child(even):not(.group-row):not(.total-row):not(.carry-row) td {
            background: #fbfcfe;
          }

          .trial-print-table .amount {
            text-align: left;
            direction: ltr;
            font-weight: 800;
            font-feature-settings: "tnum";
            white-space: nowrap;
          }

          .trial-print-table .debit { color: var(--debit); }
          .trial-print-table .credit { color: var(--credit); }

          .trial-print-table .group-row td {
            padding: 8px 6px 5px;
            border-bottom: 1px solid var(--line);
            color: var(--ink);
            background: #fff;
            font-size: 10px;
            font-weight: 900;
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
            background: #fff7ed;
            border-top: 1px solid var(--ink-2);
            border-bottom: 1px dashed var(--line);
            font-weight: 900;
          }

          .trial-print-table .page-subtotal td {
            background: #f8fafc;
            border-top: 1px dashed var(--ink-2);
            font-weight: 800;
            font-size: 9.4px;
            color: var(--ink-2);
          }

          .trial-print-table .carry-to td {
            background: #eff6ff;
            border-top: 1px dashed var(--line);
            border-bottom: 1px solid var(--ink-2);
            font-weight: 900;
            font-size: 9.8px;
          }

          .trial-print-table .total-row td {
            background: #f8fafc;
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            font-size: 10px;
            font-weight: 950;
          }

          .trial-cont-note {
            margin-top: 6px;
            text-align: center;
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 700;
            padding: 4px;
            border: 1px dashed var(--line);
            border-radius: 5px;
          }

          .trial-print-table .empty {
            padding: 18px;
            text-align: center;
            color: var(--ink-3);
          }

          .trial-print-spacer {
            flex: 1;
          }

          .trial-print-footer {
            margin-top: 10px;
            padding-top: 8px;
            border-top: 1px solid var(--line);
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: var(--ink-3);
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
          <header className="trial-print-header">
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
          </header>

          <div className="trial-print-meta">
            <span>سال مالی: {selectedFiscalYear?.name ?? DASH}</span>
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
          />

          {index < pages.length - 1 && (
            <div className="trial-cont-note">ادامه دارد ←</div>
          )}

          <div className="trial-print-spacer" />

          <footer className="trial-print-footer">
            <span>صفحه {toFa(index + 1)} از {toFa(pages.length)}</span>
            <span><b>کاربر:</b> {user?.full_name?.trim() || DASH}</span>
            <span><b>چاپ:</b> {toFa(printedAt)}</span>
          </footer>
        </div>
      ))}
    </section>
    </>
  );
}
