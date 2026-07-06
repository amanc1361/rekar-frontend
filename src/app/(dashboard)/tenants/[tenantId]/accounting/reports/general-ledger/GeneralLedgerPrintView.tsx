'use client';

import { useMemo, useEffect, useRef } from 'react';
import { formatDateTime, formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, GLReport, GLRow, LedgerAccount, Tenant, User } from '@/types/api';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';
import {
  getGeneralLedgerReportTotals,
  buildGeneralLedgerPagesFromRanges,
  type GeneralLedgerPrintCarry,
} from './generalLedgerPrint';

type Props = {
  report: GLReport;
  account: LedgerAccount;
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

function amountClass(value: string | number, side?: 'debit' | 'credit'): string {
  return cn('amount', side, Number(value) > 0 ? '' : 'amount-empty');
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

function NumberCells({ totals }: { totals: GeneralLedgerPrintCarry }) {
  return (
    <>
      <td className="amount debit">{formatNumber(totals.debit)}</td>
      <td className="amount credit">{formatNumber(totals.credit)}</td>
      <td className={balanceClass(totals.balance)}>{formatNumber(totals.balance)}</td>
    </>
  );
}

function NumberCellsNoBalance({ totals }: { totals: { debit: number; credit: number } }) {
  return (
    <>
      <td className="amount debit">{formatNumber(totals.debit)}</td>
      <td className="amount credit">{formatNumber(totals.credit)}</td>
      <td className="amount amount-empty">—</td>
    </>
  );
}

function LedgerRow({ row, index }: { row: GLRow; index: number }) {
  const description = [row.entry_description, row.line_description].filter(Boolean).join('، ');

  return (
    <tr>
      <td className="row-no">{toFa(index)}</td>
      <td className="date">{formatReportDate(row.entry_date)}</td>
      <td className="doc-no">{toFa(row.document_number)}</td>
      <td className="description">{description || DASH}</td>
      <td className={amountClass(row.debit, 'debit')}>{amount(row.debit)}</td>
      <td className={amountClass(row.credit, 'credit')}>{amount(row.credit)}</td>
      <td className={balanceClass(row.running_balance)}>{formatNumber(row.running_balance)}</td>
    </tr>
  );
}

export function GeneralLedgerPrintView({
  report, account, filter, fiscalYears, tenant, user, printDateTime,
}: Props) {
  // صفحه‌بندی اندازه‌گیری‌شده بر اساس ارتفاع واقعی سطرها
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(report.rows.length, {
    firstBodyHeight: 700,
    middleBodyHeight: 960,
    lastBodyHeight: 600,
    carryRowHeight: 26,
    footerRowsHeight: 52,
  });
  const pages = useMemo(() => buildGeneralLedgerPagesFromRanges(report, ranges), [report, ranges]);
  const totals = useMemo(() => getGeneralLedgerReportTotals(report), [report]);

  // چاپ پس از آماده‌شدن صفحه‌بندی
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
      {/* پاس اندازه‌گیری: خارج از کانتینر display:none */}
      <table
        aria-hidden="true"
        style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: '9.4px', pointerEvents: 'none', zIndex: -1 }}
      >
        <tbody ref={measureRef}>
          {report.rows.map((row, i) => {
            const description = [row.entry_description, row.line_description].filter(Boolean).join('، ');
            return (
              <tr key={`m-gl-${i}`} data-measure-row>
                <td style={{ padding: '6px 8px', lineHeight: 1.55 }}>
                  {toFa(row.document_number)} — {description || DASH}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

    <section className="general-ledger-print" aria-hidden="true">
      <style>{`
        .general-ledger-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .general-ledger-print, .general-ledger-print * { visibility: visible !important; }

          @page { size: A4 portrait; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .general-ledger-print {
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

          .gl-print-page {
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

          .gl-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .gl-print-header {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 14px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--line);
          }

          .gl-print-brand {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .gl-print-logo {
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

          .gl-print-company {
            font-size: 13px;
            font-weight: 900;
            color: var(--ink);
            line-height: 1.5;
          }

          .gl-print-sub {
            font-size: 9.5px;
            color: var(--ink-3);
            font-weight: 600;
            margin-top: 1px;
          }

          .gl-print-title {
            text-align: center;
          }

          .gl-print-title h2 {
            margin: 0;
            font-size: 20px;
            line-height: 1.15;
            font-weight: 900;
            color: var(--ink);
          }

          .gl-print-period {
            text-align: left;
            direction: rtl;
          }

          .gl-print-period .label {
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 800;
          }

          .gl-print-period .value {
            margin-top: 4px;
            font-size: 12px;
            font-weight: 900;
            color: var(--ink);
          }

          .gl-print-meta {
            margin-top: 10px;
            padding: 7px 0;
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 10px 14px;
            border-bottom: 1px solid var(--line-soft);
            color: var(--ink-2);
            font-size: 10px;
            font-weight: 700;
          }

          .gl-print-meta b {
            color: var(--ink);
            font-weight: 900;
          }

          .gl-print-table {
            width: 100%;
            margin-top: 10px;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9.5px;
          }

          .gl-print-table th {
            padding: 7px 5px;
            text-align: center;
            background: var(--soft);
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            color: var(--ink-2);
            font-weight: 900;
          }

          .gl-print-table td {
            padding: 6px 5px;
            border-bottom: 1px solid var(--line-soft);
            vertical-align: middle;
            color: var(--ink);
            font-weight: 650;
          }

          .gl-print-table tbody tr:nth-child(even):not(.carry-row):not(.total-row) td {
            background: #fbfcfe;
          }

          .gl-print-table .row-no { width: 34px; text-align: center; color: var(--ink-3); }
          .gl-print-table .date { width: 58px; text-align: center; direction: ltr; color: var(--ink-2); }
          .gl-print-table .doc-no { width: 54px; text-align: center; color: var(--ink-2); }
          .gl-print-table .description { width: auto; text-align: right; line-height: 1.55; }

          .gl-print-table .amount {
            width: 72px;
            text-align: left;
            direction: ltr;
            font-weight: 850;
            font-feature-settings: "tnum";
            white-space: nowrap;
          }

          .gl-print-table .amount-empty {
            text-align: center;
            direction: rtl;
          }

          .gl-print-table .debit { color: var(--debit); }
          .gl-print-table .credit { color: var(--credit); }
          .gl-print-table .balance.positive { color: var(--debit); }
          .gl-print-table .balance.negative { color: var(--danger); }

          .gl-print-table .carry-row td {
            background: #fff7ed;
            border-top: 1px solid var(--ink-2);
            border-bottom: 1px dashed var(--line);
            font-weight: 900;
          }

          .gl-print-table .page-subtotal td {
            background: #f8fafc;
            border-top: 1px dashed var(--ink-2);
            font-weight: 800;
            font-size: 9.4px;
            color: var(--ink-2);
          }

          .gl-print-table .carry-to td {
            background: #eff6ff;
            border-top: 1px dashed var(--line);
            border-bottom: 1px solid var(--ink-2);
            font-weight: 900;
            font-size: 9.8px;
          }

          .gl-print-table .total-row td {
            background: #f8fafc;
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            font-size: 10px;
            font-weight: 950;
          }

          .gl-cont-note {
            margin-top: 6px;
            text-align: center;
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 700;
            padding: 4px;
            border: 1px dashed var(--line);
            border-radius: 5px;
          }

          .gl-print-spacer { flex: 1; }

          .gl-print-footer {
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

          .gl-print-footer b {
            color: var(--ink-2);
            font-weight: 900;
          }
        }
      `}</style>

      {pages.map((page, pageIndex) => {
        const pageStartIndex = pages
          .slice(0, pageIndex)
          .reduce((sum, previousPage) => sum + previousPage.rows.length, 0);

        return (
          <div className="gl-print-page" key={`general-ledger-print-page-${pageIndex + 1}`}>
            <header className="gl-print-header">
              <div className="gl-print-brand">
                <div className="gl-print-logo">{tenantInitial}</div>
                <div>
                  <div className="gl-print-company">{tenantName}</div>
                  <div className="gl-print-sub">
                    {tenantOfficialName}
                    {identifiers.length > 0 ? ` · ${identifiers.join(' · ')}` : ''}
                  </div>
                </div>
              </div>

              <div className="gl-print-title">
                <h2>دفتر کل</h2>
              </div>

              <div className="gl-print-period">
                <div className="label">دوره گزارش</div>
                <div className="value">
                  {fromDate || toDate
                    ? `${formatReportDate(fromDate)} تا ${formatReportDate(toDate)}`
                    : DASH}
                </div>
              </div>
            </header>

            <div className="gl-print-meta">
              <span><b>کد حساب:</b> {toFa(report.account_code || account.code)}</span>
              <span><b>نام حساب:</b> {report.account_name || account.name}</span>
              <span><b>سطح حساب:</b> {toFa(account.level)}</span>
              <span><b>مانده ابتدای دوره:</b> {formatNumber(report.opening_balance)}</span>
              <span><b>دوره مالی:</b> {selectedFiscalYear?.name ?? DASH}</span>
              <span><b>وضعیت:</b> {statusLabel(filter.includeNonFinal)}</span>
            </div>

            <table className="gl-print-table">
              <thead>
                <tr>
                  <th className="row-no">ردیف</th>
                  <th className="date">تاریخ</th>
                  <th className="doc-no">شماره سند</th>
                  <th className="description">شرح</th>
                  <th className="amount">بدهکار</th>
                  <th className="amount">بستانکار</th>
                  <th className="amount">مانده</th>
                </tr>
              </thead>
              <tbody>
                {pageIndex > 0 && (
                  <tr className="carry-row">
                    <td colSpan={4}>نقل از صفحه قبل</td>
                    <NumberCells totals={page.carryForward} />
                  </tr>
                )}

                {page.rows.map((row, rowIndex) => (
                  <LedgerRow
                    key={`${row.entry_id}-${pageStartIndex + rowIndex}`}
                    row={row}
                    index={pageStartIndex + rowIndex + 1}
                  />
                ))}

                {pageIndex < pages.length - 1 && (
                  <>
                    <tr className="page-subtotal">
                      <td colSpan={4}>جمع گردش این صفحه</td>
                      <NumberCellsNoBalance totals={page.pageTotals} />
                    </tr>
                    <tr className="carry-to">
                      <td colSpan={4}>نقل به صفحه بعد</td>
                      <NumberCells totals={page.carryToNext} />
                    </tr>
                  </>
                )}

                {pageIndex === pages.length - 1 && (
                  <tr className="total-row">
                    <td colSpan={4}>جمع گردش دوره</td>
                    <NumberCells totals={totals} />
                  </tr>
                )}
              </tbody>
            </table>

            {pageIndex < pages.length - 1 && (
              <div className="gl-cont-note">ادامه دارد ←</div>
            )}

            <div className="gl-print-spacer" />

            <footer className="gl-print-footer">
              <span>صفحه {toFa(pageIndex + 1)} از {toFa(pages.length)}</span>
              <span><b>کاربر:</b> {user?.full_name?.trim() || DASH}</span>
              <span><b>چاپ:</b> {toFa(printedAt)}</span>
            </footer>
          </div>
        );
      })}
    </section>
    </>
  );
}
