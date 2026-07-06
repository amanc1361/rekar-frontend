'use client';

import { useMemo, useEffect, useRef, useState } from 'react';
import { cn, formatDateTime, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, JLRow, Tenant, User } from '@/types/api';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import {
  getJournalLedgerTotals,
  normalizeJournalLedgerRows,
  buildJournalLedgerPagesFromRanges,
  type JournalLedgerPrintCarry,
  type JournalLedgerPrintLine,
} from './journalLedgerPrint';
import { useMeasuredPagination } from '@/lib/print/useMeasuredPagination';

type Props = {
  entries: JLRow[];
  filter: ReportFilterValue;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
  printDateTime: string;
};

const DASH = '—';

const statusLabels: Record<JLRow['status'], string> = {
  draft: 'پیش‌نویس',
  temp: 'موقت',
  final: 'دائم',
  voided: 'لغوشده',
};

function amount(value: string | number): string {
  return Number(value) > 0 ? formatNumber(value) : DASH;
}

function amountClass(value: string | number, side: 'debit' | 'credit'): string {
  return cn('amount', side, Number(value) > 0 ? '' : 'amount-empty');
}

function formatReportDate(isoDate: string): string {
  return formatIsoJalali(isoDate, DASH);
}

function statusLabel(includeNonFinal: boolean): string {
  return includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد دائم';
}

function NumberCells({ totals }: { totals: JournalLedgerPrintCarry }) {
  return (
    <>
      <td className="amount debit">{formatNumber(totals.debit)}</td>
      <td className="amount credit">{formatNumber(totals.credit)}</td>
    </>
  );
}

function LedgerLineRow({
  row,
  index,
  showEntryHeader,
}: {
  row: JournalLedgerPrintLine;
  index: number;
  showEntryHeader: boolean;
}) {
  const description = row.line.description || row.entryDescription || DASH;

  return (
    <>
      {showEntryHeader && (
        <tr className="entry-group-row">
          <td colSpan={7}>
            سند {toFa(row.documentNumber)}
            {row.journalNumber ? ` - روزنامه ${toFa(row.journalNumber)}` : ''}
            {' - '}
            {formatReportDate(row.entryDate)}
            {' - '}
            {statusLabels[row.status]}
            {row.entryDescription ? ` - ${row.entryDescription}` : ''}
          </td>
        </tr>
      )}
      <tr>
        <td className="row-no">{toFa(index)}</td>
        <td className="date">{formatReportDate(row.entryDate)}</td>
        <td className="doc-no">{toFa(row.documentNumber)}</td>
        <td className="account">
          <span className="account-code">{toFa(row.line.account_code)}</span>
          <span>{row.line.account_name}</span>
          {row.line.dimensions_label && (
            <span className="dimension">{row.line.dimensions_label}</span>
          )}
        </td>
        <td className="description">{description}</td>
        <td className={amountClass(row.line.debit, 'debit')}>{amount(row.line.debit)}</td>
        <td className={amountClass(row.line.credit, 'credit')}>{amount(row.line.credit)}</td>
      </tr>
    </>
  );
}

export function JournalLedgerPrintView({
  entries, filter, fiscalYears, tenant, user, printDateTime,
}: Props) {
  const rows = useMemo(() => normalizeJournalLedgerRows(entries), [entries]);

  // صفحه‌بندی اندازه‌گیری‌شده: ارتفاع واقعی هر ردیف (همراه با هدر گروه سند در صورت وجود)
  const { measureRef, pages: ranges, ready } = useMeasuredPagination(rows.length, {
    firstBodyHeight: 610,
    middleBodyHeight: 760,
    lastBodyHeight: 560,
    carryRowHeight: 34,
    footerRowsHeight: 68,
  });
  const pages = useMemo(() => buildJournalLedgerPagesFromRanges(rows, ranges), [rows, ranges]);
  const totals = useMemo(() => getJournalLedgerTotals(entries), [entries]);

  // هماهنگی چاپ: درخواست چاپ از کلاینت ذخیره می‌شود و فقط پس از آماده‌شدن
  // صفحه‌بندی اندازه‌گیری‌شده، window.print() فراخوانی می‌شود.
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
      {/* پاس اندازه‌گیری: خارج از کانتینر display:none تا ابعاد واقعی خوانده شود */}
      <table
        aria-hidden="true"
        className="jl-measure-table"
        style={{ position: 'fixed', top: 0, left: '-99999px', width: '186mm', borderCollapse: 'collapse', tableLayout: 'fixed', fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif', fontSize: '9.4px', pointerEvents: 'none', zIndex: -1 }}
      >
        <tbody ref={measureRef}>
          {rows.map((row, i) => {
            const prev = i > 0 ? rows[i - 1] : null;
            const showHeader = !prev || prev.entryId !== row.entryId;
            const description = row.line.description || row.entryDescription || DASH;
            return (
              <tr key={`m-${row.entryId}-${i}`} data-measure-row>
                <td style={{ padding: 0 }}>
                  {showHeader && (
                    <div style={{ padding: '5px 8px', fontWeight: 800, lineHeight: 1.5 }}>
                      سند {toFa(row.documentNumber)} - {description}
                    </div>
                  )}
                  <div style={{ padding: '6px 8px', lineHeight: 1.55 }}>
                    {toFa(row.line.account_code)} {row.line.account_name}
                    {row.line.dimensions_label ? ` · ${row.line.dimensions_label}` : ''} — {description}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

    <section className="journal-ledger-print" aria-hidden="true">
      <style>{`
        .journal-ledger-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .journal-ledger-print, .journal-ledger-print * { visibility: visible !important; }

          @page { size: A4 portrait; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .journal-ledger-print {
            --ink: #111827;
            --ink-2: #374151;
            --ink-3: #94a3b8;
            --line: #d8dee8;
            --line-soft: #eef2f7;
            --soft: #f8fafc;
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

          .jl-print-page {
            width: 210mm;
            height: 297mm;
            padding: 12mm 12mm 10mm;
            background: #fff;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            page-break-after: always;
            break-after: page;
          }

          .jl-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .jl-print-header {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 14px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--line);
          }

          .jl-print-brand {
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .jl-print-logo {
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

          .jl-print-company {
            font-size: 13px;
            font-weight: 900;
            color: var(--ink);
            line-height: 1.5;
          }

          .jl-print-sub {
            font-size: 9.5px;
            color: var(--ink-3);
            font-weight: 600;
            margin-top: 1px;
          }

          .jl-print-title {
            text-align: center;
          }

          .jl-print-title h2 {
            margin: 0;
            font-size: 20px;
            line-height: 1.15;
            font-weight: 900;
            color: var(--ink);
          }

          .jl-print-period {
            text-align: left;
            direction: rtl;
          }

          .jl-print-period .label {
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 800;
          }

          .jl-print-period .value {
            margin-top: 4px;
            font-size: 12px;
            font-weight: 900;
            color: var(--ink);
          }

          .jl-print-meta {
            margin-top: 10px;
            padding: 7px 0;
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 10px 14px;
            border-bottom: 1px solid var(--line-soft);
            color: var(--ink-2);
            font-size: 10px;
            font-weight: 700;
          }

          .jl-print-meta b {
            color: var(--ink);
            font-weight: 900;
          }

          .jl-print-table {
            width: 100%;
            margin-top: 10px;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9.2px;
          }

          .jl-print-table th {
            padding: 7px 4px;
            text-align: center;
            background: var(--soft);
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            color: var(--ink-2);
            font-weight: 900;
          }

          .jl-print-table td {
            padding: 5.5px 4px;
            border-bottom: 1px solid var(--line-soft);
            vertical-align: middle;
            color: var(--ink);
            font-weight: 650;
          }

          .jl-print-table tbody tr:nth-child(even):not(.entry-group-row):not(.carry-row):not(.total-row) td {
            background: #fbfcfe;
          }

          .jl-print-table .row-no { width: 32px; text-align: center; color: var(--ink-3); }
          .jl-print-table .date { width: 56px; text-align: center; direction: ltr; color: var(--ink-2); }
          .jl-print-table .doc-no { width: 54px; text-align: center; color: var(--ink-2); }
          .jl-print-table .account { width: 128px; text-align: right; line-height: 1.5; }
          .jl-print-table .description { width: auto; text-align: right; line-height: 1.55; }
          .jl-print-table .account-code {
            color: var(--ink-3);
            direction: ltr;
            display: inline-block;
            margin-left: 5px;
            font-weight: 850;
          }
          .jl-print-table .dimension {
            display: block;
            color: var(--ink-3);
            font-size: 8.5px;
            margin-top: 1px;
          }

          .jl-print-table .amount {
            width: 72px;
            text-align: left;
            direction: ltr;
            font-weight: 850;
            font-feature-settings: "tnum";
            white-space: nowrap;
          }

          .jl-print-table .amount-empty {
            text-align: center;
            direction: rtl;
          }

          .jl-print-table .debit { color: var(--debit); }
          .jl-print-table .credit { color: var(--credit); }

          .jl-print-table .entry-group-row td {
            background: #f8fafc;
            color: var(--ink-2);
            font-size: 8.7px;
            font-weight: 850;
            border-bottom: 1px solid var(--line);
          }

          .jl-print-table .carry-row td {
            background: #fff7ed;
            border-top: 1px solid var(--ink-2);
            border-bottom: 1px dashed var(--line);
            font-weight: 900;
          }

          .jl-print-table .page-subtotal td {
            background: #f8fafc;
            border-top: 1px dashed var(--ink-2);
            font-weight: 800;
            font-size: 9.4px;
            color: var(--ink-2);
          }

          .jl-print-table .carry-to td {
            background: #eff6ff;
            border-top: 1px dashed var(--line);
            border-bottom: 1px solid var(--ink-2);
            font-weight: 900;
            font-size: 9.8px;
          }

          .jl-print-table .total-row td {
            background: #f8fafc;
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            font-size: 10px;
            font-weight: 950;
          }

          .jl-cont-note {
            margin-top: 6px;
            text-align: center;
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 700;
            padding: 4px;
            border: 1px dashed var(--line);
            border-radius: 5px;
          }

          .jl-print-spacer { flex: 1; }

          .jl-print-footer {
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

          .jl-print-footer b {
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
          <div className="jl-print-page" key={`journal-ledger-print-page-${pageIndex + 1}`}>
            <header className="jl-print-header">
              <div className="jl-print-brand">
                <div className="jl-print-logo">{tenantInitial}</div>
                <div>
                  <div className="jl-print-company">{tenantName}</div>
                  <div className="jl-print-sub">
                    {tenantOfficialName}
                    {identifiers.length > 0 ? ` · ${identifiers.join(' · ')}` : ''}
                  </div>
                </div>
              </div>

              <div className="jl-print-title">
                <h2>دفتر روزنامه</h2>
              </div>

              <div className="jl-print-period">
                <div className="label">دوره گزارش</div>
                <div className="value">
                  {fromDate || toDate
                    ? `${formatReportDate(fromDate)} تا ${formatReportDate(toDate)}`
                    : DASH}
                </div>
              </div>
            </header>

            <div className="jl-print-meta">
              <span><b>دوره مالی:</b> {selectedFiscalYear?.name ?? DASH}</span>
              <span><b>تعداد اسناد:</b> {toFa(totals.documentCount)}</span>
              <span><b>تعداد ردیف‌ها:</b> {toFa(totals.rowCount)}</span>
              <span><b>وضعیت اسناد:</b> {statusLabel(filter.includeNonFinal)}</span>
              <span><b>بازه:</b> {fromDate || toDate ? `${formatReportDate(fromDate)} تا ${formatReportDate(toDate)}` : DASH}</span>
            </div>

            <table className="jl-print-table">
              <thead>
                <tr>
                  <th className="row-no">ردیف</th>
                  <th className="date">تاریخ</th>
                  <th className="doc-no">شماره سند</th>
                  <th className="account">حساب</th>
                  <th className="description">شرح</th>
                  <th className="amount">بدهکار</th>
                  <th className="amount">بستانکار</th>
                </tr>
              </thead>
              <tbody>
                {pageIndex > 0 && (
                  <tr className="carry-row">
                    <td colSpan={5}>نقل از صفحه قبل</td>
                    <NumberCells totals={page.carryForward} />
                  </tr>
                )}

                {page.rows.map((row, rowIndex) => {
                  const previousRow = rows[pageStartIndex + rowIndex - 1];
                  const showEntryHeader = !previousRow || previousRow.entryId !== row.entryId;

                  return (
                    <LedgerLineRow
                      key={`${row.entryId}-${row.line.line_no}-${pageStartIndex + rowIndex}`}
                      row={row}
                      index={pageStartIndex + rowIndex + 1}
                      showEntryHeader={showEntryHeader}
                    />
                  );
                })}

                {pageIndex < pages.length - 1 && (
                  <>
                    <tr className="page-subtotal">
                      <td colSpan={5}>جمع این صفحه</td>
                      <NumberCells totals={page.pageTotals} />
                    </tr>
                    <tr className="carry-to">
                      <td colSpan={5}>نقل به صفحه بعد</td>
                      <NumberCells totals={page.carryToNext} />
                    </tr>
                  </>
                )}

                {pageIndex === pages.length - 1 && (
                  <tr className="total-row">
                    <td colSpan={5}>جمع کل دوره</td>
                    <NumberCells totals={totals} />
                  </tr>
                )}
              </tbody>
            </table>

            {pageIndex < pages.length - 1 && (
              <div className="jl-cont-note">ادامه دارد ←</div>
            )}

            <div className="jl-print-spacer" />

            <footer className="jl-print-footer">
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
