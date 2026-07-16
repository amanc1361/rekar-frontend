'use client';

import { formatDateTime, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, FSLReport, Tenant } from '@/types/api';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';

type Props = {
  report: FSLReport;
  filter: ReportFilterValue;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  printDateTime: string;
};

function getPeriodLabel(filter: ReportFilterValue, fiscalYears: FiscalYearAccounting[]) {
  if (filter.fromDate && filter.toDate) {
    return `از ${formatIsoJalali(filter.fromDate)} تا ${formatIsoJalali(filter.toDate)}`;
  }

  return fiscalYears.find((fy) => fy.id === filter.fiscalYearId)?.name ?? '—';
}

export function FloatingSubLedgerPrintView({
  report,
  filter,
  fiscalYears,
  tenant,
  printDateTime,
}: Props) {
  const tenantName = tenant?.legal_name?.trim() || tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const printedAt = printDateTime || formatDateTime(new Date());
  const period = getPeriodLabel(filter, fiscalYears);
  const documentStatus = [
    filter.includeNonFinal ? 'موقت' : null,
    filter.includeFinal ? 'دائم' : null,
  ].filter(Boolean).join('، ') || '—';

  return (
    <section className="floating-sub-ledger-print" aria-hidden="true">
      <style>{`
        .floating-sub-ledger-print { display: none; }
        @media print {
          body * { visibility: hidden !important; }
          .floating-sub-ledger-print, .floating-sub-ledger-print * { visibility: visible !important; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @page { size: A4 landscape; margin: 0; }
          .floating-sub-ledger-print {
            display: block !important;
            position: absolute;
            inset: 0;
            background: #fff;
            color: #111827;
            direction: rtl;
            font-family: Vazirmatn, Tahoma, Arial, sans-serif;
          }
          .fsl-print-page {
            width: 297mm;
            min-height: 210mm;
            box-sizing: border-box;
            padding: 12mm;
            background: #fff;
          }
          .fsl-print-header {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid #d1d5db;
          }
          .fsl-print-brand { display: flex; align-items: center; gap: 10px; }
          .fsl-print-logo {
            width: 40px;
            height: 40px;
            border-radius: 8px;
            display: grid;
            place-items: center;
            background: #111827;
            color: #fff;
            font-size: 20px;
            font-weight: 900;
          }
          .fsl-print-company { font-size: 16px; font-weight: 800; }
          .fsl-print-sub { margin-top: 3px; font-size: 10px; color: #6b7280; }
          .fsl-print-title { text-align: center; }
          .fsl-print-title h2 { margin: 0; font-size: 20px; font-weight: 900; }
          .fsl-print-period { margin-top: 5px; color: #6b7280; font-size: 11px; font-weight: 600; }
          .fsl-print-date { justify-self: end; color: #6b7280; font-size: 11px; font-weight: 600; }
          .fsl-print-meta {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 0;
            margin-top: 12px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            overflow: hidden;
          }
          .fsl-print-meta div {
            padding: 8px 10px;
            border-left: 1px solid #e5e7eb;
          }
          .fsl-print-meta div:last-child { border-left: none; }
          .fsl-print-meta span {
            display: block;
            color: #6b7280;
            font-size: 10px;
            font-weight: 700;
            margin-bottom: 3px;
          }
          .fsl-print-meta strong { font-size: 12px; color: #111827; }
          .fsl-print-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin-top: 12px;
            border: 1px solid #d1d5db;
            font-size: 10.5px;
          }
          .fsl-print-table th {
            background: #f3f4f6;
            color: #4b5563;
            font-size: 10px;
            font-weight: 800;
            padding: 7px 6px;
            border-bottom: 1px solid #d1d5db;
            border-left: 1px solid #e5e7eb;
            text-align: right;
          }
          .fsl-print-table td {
            padding: 6px;
            border-bottom: 1px solid #f3f4f6;
            border-left: 1px solid #e5e7eb;
            vertical-align: top;
          }
          .fsl-print-table th:last-child,
          .fsl-print-table td:last-child { border-left: none; }
          .fsl-print-table tbody tr:nth-child(even):not(.fsl-summary-row) td { background: #fafafa; }
          .fsl-print-table .date { direction: ltr; text-align: left; color: #4b5563; width: 27mm; }
          .fsl-print-table .num { text-align: center; color: #6b7280; width: 10mm; }
          .fsl-print-table .doc { width: 18mm; color: #6b7280; }
          .fsl-print-table .account { width: 42mm; }
          .fsl-print-table .amount { direction: ltr; text-align: left; white-space: nowrap; width: 26mm; font-weight: 700; }
          .fsl-print-table .desc { color: #374151; }
          .fsl-summary-row td {
            background: #f9fafb;
            font-weight: 800;
            border-top: 1px solid #d1d5db;
          }
          .fsl-print-footer {
            margin-top: 12px;
            padding-top: 9px;
            border-top: 1px solid #e5e7eb;
            display: flex;
            justify-content: space-between;
            color: #6b7280;
            font-size: 10px;
            font-weight: 600;
          }
        }
      `}</style>

      <div className="fsl-print-page">
        <header className="fsl-print-header">
          <div className="fsl-print-brand">
            <div className="fsl-print-logo">{tenantInitial}</div>
            <div>
              <div className="fsl-print-company">{tenantName}</div>
              <div className="fsl-print-sub">گزارش حسابداری</div>
            </div>
          </div>
          <div className="fsl-print-title">
            <h2>کارت حساب تفصیل</h2>
            <div className="fsl-print-period">{period}</div>
          </div>
          <div className="fsl-print-date">چاپ: {toFa(printedAt)}</div>
        </header>

        <div className="fsl-print-meta">
          <div>
            <span>تفصیل</span>
            <strong>{report.sub_code} — {report.sub_name}</strong>
          </div>
          <div>
            <span>نوع تفصیلی</span>
            <strong>{report.dimension_type || '—'}</strong>
          </div>
          <div>
            <span>وضعیت اسناد</span>
            <strong>{documentStatus}</strong>
          </div>
          <div>
            <span>تعداد ردیف</span>
            <strong>{toFa(report.rows.length)}</strong>
          </div>
        </div>

        <table className="fsl-print-table">
          <thead>
            <tr>
              <th className="num">#</th>
              <th className="date">تاریخ</th>
              <th className="doc">سند</th>
              <th className="account">حساب</th>
              <th className="desc">شرح</th>
              <th className="amount">بدهکار</th>
              <th className="amount">بستانکار</th>
              <th className="amount">مانده</th>
            </tr>
          </thead>
          <tbody>
            <tr className="fsl-summary-row">
              <td colSpan={7}>مانده ابتدای دوره</td>
              <td className="amount">{formatNumber(report.opening_balance)}</td>
            </tr>
            {report.rows.map((row, index) => (
              <tr key={`${row.entry_id}-${index}`}>
                <td className="num">{toFa(index + 1)}</td>
                <td className="date">{formatIsoJalali(row.entry_date)}</td>
                <td className="doc">#{toFa(row.document_number)}</td>
                <td className="account">{row.account_code} — {row.account_name}</td>
                <td className="desc">{row.line_description || row.entry_description}</td>
                <td className="amount">{Number(row.debit) > 0 ? formatNumber(row.debit) : '—'}</td>
                <td className="amount">{Number(row.credit) > 0 ? formatNumber(row.credit) : '—'}</td>
                <td className="amount">{formatNumber(row.running_balance)}</td>
              </tr>
            ))}
            <tr className="fsl-summary-row">
              <td colSpan={5}>جمع کل / مانده پایان دوره</td>
              <td className="amount">{formatNumber(report.total_debit)}</td>
              <td className="amount">{formatNumber(report.total_credit)}</td>
              <td className="amount">{formatNumber(report.closing_balance)}</td>
            </tr>
          </tbody>
        </table>

        <footer className="fsl-print-footer">
          <span>ریکار</span>
          <span>دوره: {period}</span>
        </footer>
      </div>
    </section>
  );
}
