'use client';

import { useMemo } from 'react';
import { formatDateTime, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, PnLReport, Tenant, User } from '@/types/api';
import {
  paginateProfitLossForPrint,
  type ProfitLossPrintRow,
} from './profitLossPrint';

type Props = {
  report: PnLReport;
  fiscalYears: FiscalYearAccounting[];
  fiscalYearId: string;
  fromDate: string;
  toDate: string;
  includeNonFinal: boolean;
  tenant: Tenant | null;
  user: User | null;
  printDateTime: string;
};

const DASH = '—';

function statusLabel(includeNonFinal: boolean): string {
  return includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد قطعی';
}

function formatReportDate(isoDate: string): string {
  return formatIsoJalali(isoDate, DASH);
}

function signedAmount(value: number, tone?: 'success' | 'danger'): string {
  if (value < 0) return `(${formatNumber(Math.abs(value))})`;
  if (tone === 'danger') return `(${formatNumber(value)})`;
  return formatNumber(value);
}

function SummaryBox({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone?: 'success' | 'danger';
}) {
  const numericValue = Number(value);

  return (
    <div className={`pl-print-summary-box ${tone ?? ''}`}>
      <div>{label}</div>
      <strong>{signedAmount(numericValue, tone)}</strong>
    </div>
  );
}

function ProfitLossPrintTable({
  rows,
  showCarryForward,
  carryForward,
  showPageSubtotal,
  pageContribution,
  carryToNext,
}: {
  rows: ProfitLossPrintRow[];
  showCarryForward: boolean;
  carryForward: number;
  showPageSubtotal: boolean;
  pageContribution: number;
  carryToNext: number;
}) {
  return (
    <table className="pl-print-table">
      <thead>
        <tr>
          <th className="description">شرح</th>
          <th className="amount">دوره جاری</th>
        </tr>
      </thead>
      <tbody>
        {showCarryForward && (
          <tr className="carry-row">
            <td>نقل از صفحه قبل (سود/زیان جزئی)</td>
            <td className="amount">{signedAmount(carryForward, carryForward < 0 ? 'danger' : undefined)}</td>
          </tr>
        )}

        {rows.map((row) => (
          <tr key={row.key} className={`${row.kind}-row ${row.tone ?? ''}`}>
            <td
              className="description"
              style={{ paddingInlineStart: `${7 + row.depth * 11}px` }}
            >
              {row.kind === 'section' && <span className="section-mark" />}
              {row.label}
            </td>
            <td className="amount">
              {row.value === null ? '' : signedAmount(row.value, row.tone)}
            </td>
          </tr>
        ))}

        {showPageSubtotal && (
          <>
            <tr className="page-subtotal-row">
              <td>جمع سهم این صفحه</td>
              <td className="amount">{signedAmount(pageContribution, pageContribution < 0 ? 'danger' : undefined)}</td>
            </tr>
            <tr className="carry-to-row">
              <td>نقل به صفحه بعد</td>
              <td className="amount">{signedAmount(carryToNext, carryToNext < 0 ? 'danger' : undefined)}</td>
            </tr>
          </>
        )}
      </tbody>
    </table>
  );
}

export function ProfitLossPrintView({
  report,
  fiscalYears,
  fiscalYearId,
  fromDate,
  toDate,
  includeNonFinal,
  tenant,
  user,
  printDateTime,
}: Props) {
  const pages = useMemo(() => paginateProfitLossForPrint(report), [report]);
  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === fiscalYearId) ?? null;
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean);
  const printedAt = printDateTime || formatDateTime(new Date());
  const reportFromDate = report.from_date || fromDate;
  const reportToDate = report.to_date || toDate;
  const netIncome = Number(report.net_income);
  const netTone = netIncome >= 0 ? 'success' : 'danger';

  return (
    <section className="profit-loss-print" aria-hidden="true">
      <style>{`
        .profit-loss-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .profit-loss-print, .profit-loss-print * { visibility: visible !important; }

          @page { size: A4 portrait; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .profit-loss-print {
            --ink: #111827;
            --ink-2: #374151;
            --ink-3: #94a3b8;
            --line: #d8dee8;
            --line-soft: #eef2f7;
            --soft: #f8fafc;
            --accent: #2563eb;
            --success: #059669;
            --danger: #dc2626;
            display: block !important;
            position: absolute;
            inset: 0;
            direction: rtl;
            color: var(--ink);
            background: #fff;
            font-family: Vazirmatn, Vazir, Tahoma, Arial, sans-serif;
          }

          .pl-print-page {
            width: 210mm;
            min-height: 297mm;
            height: 297mm;
            overflow: hidden;
            padding: 12mm 13mm 10mm;
            background: #fff;
            display: flex;
            flex-direction: column;
            page-break-after: always;
            break-after: page;
          }

          .pl-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .pl-print-header {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 14px;
            padding-bottom: 9px;
            border-bottom: 1px solid var(--line);
          }

          .pl-print-brand {
            display: flex;
            align-items: center;
            gap: 9px;
          }

          .pl-print-logo {
            width: 36px;
            height: 36px;
            border-radius: 9px;
            display: grid;
            place-items: center;
            background: var(--ink);
            color: #fff;
            font-size: 18px;
            font-weight: 900;
          }

          .pl-print-company {
            font-size: 12px;
            line-height: 1.5;
            font-weight: 900;
          }

          .pl-print-sub {
            margin-top: 1px;
            color: var(--ink-3);
            font-size: 8.5px;
            font-weight: 650;
          }

          .pl-print-title {
            text-align: center;
          }

          .pl-print-title h2 {
            margin: 0;
            font-size: 18px;
            line-height: 1.15;
            font-weight: 950;
          }

          .pl-print-period {
            text-align: left;
          }

          .pl-print-period .label {
            color: var(--ink-3);
            font-size: 8.5px;
            font-weight: 900;
          }

          .pl-print-period .value {
            margin-top: 4px;
            color: var(--ink);
            font-size: 11px;
            font-weight: 900;
          }

          .pl-print-meta {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            margin-top: 8px;
            padding: 6px 0 8px;
            color: var(--ink-2);
            border-bottom: 1px solid var(--line-soft);
            font-size: 9.5px;
            font-weight: 750;
          }

          .pl-print-summary {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
            margin-top: 10px;
          }

          .pl-print-summary-box {
            min-height: 42px;
            padding: 7px 10px;
            border: 1px solid var(--line);
            border-radius: 5px;
            background: #fff;
            color: var(--ink-3);
            font-size: 8.5px;
            font-weight: 800;
          }

          .pl-print-summary-box strong {
            display: block;
            margin-top: 5px;
            direction: ltr;
            text-align: left;
            color: var(--ink);
            font-size: 13px;
            font-weight: 950;
            font-feature-settings: "tnum";
          }

          .pl-print-summary-box.success strong { color: var(--success); }
          .pl-print-summary-box.danger strong { color: var(--danger); }

          .pl-print-table {
            width: 100%;
            margin-top: 12px;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9.5px;
          }

          .pl-print-table th {
            padding: 7px 6px;
            text-align: right;
            background: var(--soft);
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            color: var(--ink-2);
            font-weight: 900;
          }

          .pl-print-table th.amount,
          .pl-print-table td.amount {
            width: 128px;
            text-align: left;
            direction: ltr;
            white-space: nowrap;
            font-feature-settings: "tnum";
          }

          .pl-print-table td {
            padding: 6px;
            border-bottom: 1px solid var(--line-soft);
            vertical-align: middle;
            color: var(--ink-2);
            font-weight: 650;
          }

          .pl-print-table tbody tr:nth-child(even):not(.section-row):not(.subtotal-row):not(.total-row):not(.carry-row) td {
            background: #fbfcfe;
          }

          .pl-print-table .section-row td {
            padding-top: 9px;
            padding-bottom: 5px;
            border-bottom: 1px solid var(--line);
            background: #fff;
            color: var(--ink);
            font-size: 10px;
            font-weight: 950;
          }

          .pl-print-table .section-mark {
            display: inline-block;
            width: 3px;
            height: 12px;
            margin-left: 6px;
            vertical-align: -2px;
            border-radius: 2px;
            background: var(--accent);
          }

          .pl-print-table .account-row td.amount {
            color: var(--ink);
            font-weight: 800;
          }

          .pl-print-table .subtotal-row td {
            border-top: 1px solid var(--line);
            border-bottom: 1px solid var(--ink);
            background: #fff;
            color: var(--ink);
            font-weight: 950;
          }

          .pl-print-table .total-row td {
            padding-top: 8px;
            padding-bottom: 8px;
            border-top: 1px solid var(--ink);
            border-bottom: 2px solid var(--ink);
            background: #fff;
            color: var(--ink);
            font-size: 10px;
            font-weight: 950;
          }

          .pl-print-table .success td.amount { color: var(--success); }
          .pl-print-table .danger td.amount { color: var(--danger); }

          .pl-print-table .carry-row td {
            background: #fff7ed;
            border-top: 1px solid var(--ink-2);
            border-bottom: 1px dashed var(--line);
            color: var(--ink);
            font-weight: 950;
          }

          .pl-print-table .page-subtotal-row td {
            background: #f8fafc;
            border-top: 1px dashed var(--ink-2);
            font-weight: 800;
            font-size: 9.4px;
            color: var(--ink-2);
          }

          .pl-print-table .carry-to-row td {
            background: #eff6ff;
            border-top: 1px dashed var(--line);
            border-bottom: 1px solid var(--ink-2);
            font-weight: 900;
            font-size: 9.8px;
          }

          .pl-cont-note {
            margin-top: 6px;
            text-align: center;
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 700;
            padding: 4px;
            border: 1px dashed var(--line);
            border-radius: 5px;
          }

          .pl-print-spacer {
            flex: 1;
          }

          .pl-print-footer {
            margin-top: 10px;
            padding-top: 8px;
            border-top: 1px solid var(--line);
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: var(--ink-3);
            font-size: 8.8px;
            font-weight: 700;
          }

          .pl-print-footer b {
            color: var(--ink-2);
            font-weight: 900;
          }
        }
      `}</style>

      {pages.map((page, index) => (
        <div className="pl-print-page" key={`profit-loss-print-page-${index + 1}`}>
          <header className="pl-print-header">
            <div className="pl-print-brand">
              <div className="pl-print-logo">{tenantInitial}</div>
              <div>
                <div className="pl-print-company">{tenantName}</div>
                <div className="pl-print-sub">
                  {tenantOfficialName}
                  {identifiers.length > 0 ? ` · ${identifiers.join(' · ')}` : ''}
                </div>
              </div>
            </div>

            <div className="pl-print-title">
              <h2>صورت سود و زیان</h2>
            </div>

            <div className="pl-print-period">
              <div className="label">دوره گزارش</div>
              <div className="value">
                {reportFromDate || reportToDate
                  ? `${formatReportDate(reportFromDate)} تا ${formatReportDate(reportToDate)}`
                  : DASH}
              </div>
            </div>
          </header>

          <div className="pl-print-meta">
            <span>از تاریخ: {formatReportDate(reportFromDate)}</span>
            <span>تا تاریخ: {formatReportDate(reportToDate)}</span>
            <span>سال مالی: {selectedFiscalYear?.name ?? DASH}</span>
            <span>{statusLabel(includeNonFinal)}</span>
          </div>

          {index === 0 && (
            <div className="pl-print-summary">
              <SummaryBox label="درآمد کل" value={report.total_revenue} tone="success" />
              <SummaryBox label="هزینه‌های کل" value={report.total_expense} tone="danger" />
              <SummaryBox
                label={netIncome >= 0 ? 'سود خالص' : 'زیان خالص'}
                value={Math.abs(netIncome)}
                tone={netTone}
              />
            </div>
          )}

          <ProfitLossPrintTable
            rows={page.rows}
            showCarryForward={index > 0}
            carryForward={page.carryForward}
            showPageSubtotal={index < pages.length - 1}
            pageContribution={page.pageContribution}
            carryToNext={page.carryToNext}
          />

          {index < pages.length - 1 && (
            <div className="pl-cont-note">ادامه دارد ←</div>
          )}

          <div className="pl-print-spacer" />

          <footer className="pl-print-footer">
            <span>صفحه {toFa(index + 1)} از {toFa(pages.length)}</span>
            <span><b>کاربر:</b> {user?.full_name?.trim() || DASH}</span>
            <span><b>چاپ:</b> {toFa(printedAt)}</span>
          </footer>
        </div>
      ))}
    </section>
  );
}
