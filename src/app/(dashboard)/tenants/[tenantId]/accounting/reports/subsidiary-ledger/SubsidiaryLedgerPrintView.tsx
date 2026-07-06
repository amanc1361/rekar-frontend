'use client';

import { useMemo, useEffect, useRef } from 'react';
import { formatDateTime, formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type {
  DimensionType,
  FiscalYearAccounting,
  LedgerAccount,
  SLReport,
  Tenant,
  User,
} from '@/types/api';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';
import {
  getSubsidiaryLedgerReportTotals,
  normalizeSubsidiaryLedgerRows,
  buildSubsidiaryLedgerPagesFromRanges,
  type SubsidiaryLedgerPrintRow,
  type SubsidiaryLedgerPrintTotals,
} from './subsidiaryLedgerPrint';

type Props = {
  report: SLReport;
  account: LedgerAccount;
  dimensionType: DimensionType | null;
  filter: ReportFilterValue;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
  printDateTime: string;
};

const DASH = '—';

function amount(value: string | number): string {
  return Number(value) !== 0 ? formatNumber(value) : DASH;
}

function amountClass(value: string | number, side?: 'debit' | 'credit'): string {
  return cn('amount', side, Number(value) !== 0 ? '' : 'amount-empty');
}

function balanceClass(value: string | number): string {
  return cn(
    'amount balance',
    Number(value) > 0 ? 'positive' : Number(value) < 0 ? 'negative' : 'amount-empty'
  );
}

function formatReportDate(isoDate: string): string {
  return formatIsoJalali(isoDate, DASH);
}

function statusLabel(includeNonFinal: boolean): string {
  return includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد دائم';
}

function NumberCells({ totals }: { totals: SubsidiaryLedgerPrintTotals }) {
  return (
    <>
      <td className={balanceClass(totals.openingBalance)}>{amount(totals.openingBalance)}</td>
      <td className={amountClass(totals.debit, 'debit')}>{amount(totals.debit)}</td>
      <td className={amountClass(totals.credit, 'credit')}>{amount(totals.credit)}</td>
      <td className={balanceClass(totals.closingBalance)}>{amount(totals.closingBalance)}</td>
    </>
  );
}

function DetailRow({ row }: { row: SubsidiaryLedgerPrintRow }) {
  return (
    <tr>
      <td className="code">{toFa(row.code)}</td>
      <td className="account">{row.name || DASH}</td>
      <td className={balanceClass(row.openingBalance)}>{amount(row.openingBalance)}</td>
      <td className={amountClass(row.debit, 'debit')}>{amount(row.debit)}</td>
      <td className={amountClass(row.credit, 'credit')}>{amount(row.credit)}</td>
      <td className={balanceClass(row.closingBalance)}>{amount(row.closingBalance)}</td>
    </tr>
  );
}

export function SubsidiaryLedgerPrintView({
  report,
  account,
  dimensionType,
  filter,
  fiscalYears,
  tenant,
  user,
  printDateTime,
}: Props) {
  const slRows = useMemo(() => normalizeSubsidiaryLedgerRows(report), [report]);
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(slRows.length, {
    firstBodyHeight: 700,
    middleBodyHeight: 960,
    lastBodyHeight: 600,
    carryRowHeight: 26,
    footerRowsHeight: 52,
  });
  const pages = useMemo(() => buildSubsidiaryLedgerPagesFromRanges(report, ranges), [report, ranges]);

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
  const totals = useMemo(() => getSubsidiaryLedgerReportTotals(report), [report]);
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
  const period = fromDate || toDate
    ? `${formatReportDate(fromDate)} تا ${formatReportDate(toDate)}`
    : DASH;

  return (
    <>
      <table
        aria-hidden="true"
        style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: '9.4px', pointerEvents: 'none', zIndex: -1 }}
      >
        <tbody ref={measureRef}>
          {slRows.map((row, i) => (
            <tr key={`m-sl-${row.key}-${i}`} data-measure-row>
              <td style={{ padding: '7px 8px', lineHeight: 1.5 }}>
                {toFa(row.code)} — {row.name || DASH}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    <section className="subsidiary-ledger-print" aria-hidden="true">
      <style>{`
        .subsidiary-ledger-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .subsidiary-ledger-print, .subsidiary-ledger-print * { visibility: visible !important; }

          @page { size: A4 portrait; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .subsidiary-ledger-print {
            --ink: #111827;
            --ink-2: #374151;
            --ink-3: #94a3b8;
            --line: #d8dee8;
            --line-soft: #eef2f7;
            --soft: #f8fafc;
            --debit: #214f9d;
            --credit: #087f5b;
            --danger: #b42318;
            display: block !important;
            position: absolute;
            inset: 0;
            direction: rtl;
            color: var(--ink);
            background: #fff;
            font-family: Vazirmatn, Vazir, Tahoma, Arial, sans-serif;
          }

          .sl-print-page {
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

          .sl-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .sl-print-header {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 14px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--line);
          }

          .sl-print-brand {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .sl-print-logo {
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

          .sl-print-company {
            font-size: 13px;
            font-weight: 900;
            color: var(--ink);
            line-height: 1.5;
          }

          .sl-print-sub {
            font-size: 9.5px;
            color: var(--ink-3);
            font-weight: 600;
            margin-top: 1px;
          }

          .sl-print-title {
            text-align: center;
          }

          .sl-print-title h2 {
            margin: 0;
            font-size: 20px;
            line-height: 1.15;
            font-weight: 900;
            color: var(--ink);
          }

          .sl-print-title .sub {
            margin-top: 2px;
            color: var(--ink-3);
            font-size: 8px;
            font-weight: 800;
          }

          .sl-print-period {
            text-align: left;
            direction: rtl;
          }

          .sl-print-period .label {
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 800;
          }

          .sl-print-period .value {
            margin-top: 4px;
            font-size: 12px;
            font-weight: 900;
            color: var(--ink);
          }

          .sl-print-meta {
            margin-top: 10px;
            padding: 7px 0;
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 8px 14px;
            border-bottom: 1px solid var(--line-soft);
            color: var(--ink-2);
            font-size: 10px;
            font-weight: 700;
          }

          .sl-print-meta b {
            color: var(--ink);
            font-weight: 900;
          }

          .sl-print-table {
            width: 100%;
            margin-top: 10px;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9.5px;
          }

          .sl-print-table th {
            padding: 7px 5px;
            text-align: center;
            background: var(--soft);
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            color: var(--ink-2);
            font-weight: 900;
          }

          .sl-print-table td {
            padding: 6px 5px;
            border-bottom: 1px solid var(--line-soft);
            vertical-align: middle;
            color: var(--ink);
            font-weight: 650;
          }

          .sl-print-table tbody tr:nth-child(even):not(.carry-row):not(.total-row) td {
            background: #fbfcfe;
          }

          .sl-print-table .code {
            width: 64px;
            text-align: center;
            color: var(--ink-2);
            font-weight: 800;
          }

          .sl-print-table .account {
            width: 145px;
            text-align: right;
          }

          .sl-print-table .amount {
            text-align: left;
            direction: ltr;
            font-weight: 850;
            font-feature-settings: "tnum";
            white-space: nowrap;
          }

          .sl-print-table .amount-empty {
            text-align: center;
            direction: rtl;
          }

          .sl-print-table .debit { color: var(--debit); }
          .sl-print-table .credit { color: var(--credit); }
          .sl-print-table .balance.positive { color: var(--debit); }
          .sl-print-table .balance.negative { color: var(--danger); }

          .sl-print-table .carry-row td {
            background: #fff7ed;
            border-top: 1px solid var(--ink-2);
            border-bottom: 1px dashed var(--line);
            font-weight: 900;
          }

          .sl-print-table .page-subtotal td {
            background: #f8fafc;
            border-top: 1px dashed var(--ink-2);
            font-weight: 800;
            font-size: 9.6px;
            color: var(--ink-2);
          }

          .sl-print-table .carry-to td {
            background: #eff6ff;
            border-top: 1px dashed var(--line);
            border-bottom: 1px solid var(--ink-2);
            font-weight: 900;
            font-size: 10px;
          }

          .sl-print-table .total-row td {
            background: #f8fafc;
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            font-size: 10px;
            font-weight: 950;
          }

          .sl-cont-note {
            margin-top: 6px;
            text-align: center;
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 700;
            padding: 4px;
            border: 1px dashed var(--line);
            border-radius: 5px;
          }

          .sl-print-spacer {
            flex: 1;
          }

          .sl-print-footer {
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

          .sl-print-footer b {
            color: var(--ink-2);
            font-weight: 900;
          }
        }
      `}</style>

      {pages.map((page, pageIndex) => (
        <div className="sl-print-page" key={`subsidiary-ledger-print-page-${pageIndex + 1}`}>
          <header className="sl-print-header">
            <div className="sl-print-brand">
              <div className="sl-print-logo">{tenantInitial}</div>
              <div>
                <div className="sl-print-company">{tenantName}</div>
                <div className="sl-print-sub">
                  {tenantOfficialName}
                  {identifiers.length > 0 ? ` - ${identifiers.join(' - ')}` : ''}
                </div>
              </div>
            </div>

            <div className="sl-print-title">
              <h2>دفتر معین</h2>
              <div className="sub">گزارش حساب‌های تفصیلی</div>
            </div>

            <div className="sl-print-period">
              <div className="label">دوره گزارش</div>
              <div className="value">{period}</div>
            </div>
          </header>

          <div className="sl-print-meta">
            <span><b>حساب معین:</b> {toFa(report.account_code || account.code)} - {report.account_name || account.name}</span>
            <span><b>نوع تفصیلی:</b> {dimensionType?.name ?? report.group_by ?? DASH}</span>
            <span><b>تعداد حساب تفصیلی:</b> {toFa(report.groups.length)}</span>
            <span><b>جمع مانده معین:</b> {formatNumber(totals.closingBalance)}</span>
            <span><b>دوره مالی:</b> {selectedFiscalYear?.name ?? DASH}</span>
            <span><b>وضعیت:</b> {statusLabel(filter.includeNonFinal)}</span>
          </div>

          <table className="sl-print-table">
            <thead>
              <tr>
                <th className="code">کد</th>
                <th className="account">نام حساب تفصیلی</th>
                <th className="amount">مانده ابتدای دوره</th>
                <th className="amount">گردش بدهکار</th>
                <th className="amount">گردش بستانکار</th>
                <th className="amount">مانده پایان دوره</th>
              </tr>
            </thead>
            <tbody>
              {pageIndex > 0 && (
                <tr className="carry-row">
                  <td colSpan={2}>نقل از صفحه قبل</td>
                  <NumberCells totals={page.carryForward} />
                </tr>
              )}

              {page.rows.map((row) => (
                <DetailRow row={row} key={row.key} />
              ))}

              {pageIndex < pages.length - 1 && (
                <>
                  <tr className="page-subtotal">
                    <td colSpan={2}>جمع این صفحه</td>
                    <NumberCells totals={page.pageTotals} />
                  </tr>
                  <tr className="carry-to">
                    <td colSpan={2}>نقل به صفحه بعد</td>
                    <NumberCells totals={page.carryToNext} />
                  </tr>
                </>
              )}

              {pageIndex === pages.length - 1 && report.groups.length > 0 && (
                <tr className="total-row">
                  <td colSpan={2}>جمع کل حساب معین</td>
                  <NumberCells totals={totals} />
                </tr>
              )}
            </tbody>
          </table>

          {pageIndex < pages.length - 1 && (
            <div className="sl-cont-note">ادامه دارد ←</div>
          )}

          <div className="sl-print-spacer" />

          <footer className="sl-print-footer">
            <span>صفحه {toFa(pageIndex + 1)} از {toFa(pages.length)}</span>
            <span><b>کاربر:</b> {user?.full_name?.trim() || DASH}</span>
            <span><b>چاپ:</b> {toFa(printedAt)}</span>
          </footer>
        </div>
      ))}
    </section>
    </>
  );
}
