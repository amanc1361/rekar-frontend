'use client';

import { useMemo } from 'react';
import { formatDateTime, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type {
  BalanceSheetReport, FiscalYearAccounting, Tenant, User,
} from '@/types/api';
import {
  getBalanceSheetLiabilityEquityTotal,
  paginateBalanceSheetForPrint,
  type BalanceSheetPrintRow,
} from './balanceSheetPrint';

type Props = {
  report: BalanceSheetReport;
  fiscalYears: FiscalYearAccounting[];
  fiscalYearId: string;
  asOfDate: string;
  includeNonFinal: boolean;
  tenant: Tenant | null;
  user: User | null;
  printDateTime: string;
};

const DASH = '—';

function statusLabel(includeNonFinal: boolean): string {
  return includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد قطعی';
}

function amount(value: number | null): string {
  return value === null ? '' : formatNumber(value);
}

function SummaryBox({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bs-print-summary-box">
      <div>{label}</div>
      <strong>{formatNumber(value)}</strong>
    </div>
  );
}

function BalanceSheetPrintTable({
  assetRows,
  liabilityEquityRows,
  showCarryForward,
  carryAssets,
  carryLiabilityEquity,
  showPageSubtotal,
  pageAssets,
  pageLiabilityEquity,
  carryToAssets,
  carryToLiabilityEquity,
}: {
  assetRows: BalanceSheetPrintRow[];
  liabilityEquityRows: BalanceSheetPrintRow[];
  showCarryForward: boolean;
  carryAssets: number;
  carryLiabilityEquity: number;
  showPageSubtotal: boolean;
  pageAssets: number;
  pageLiabilityEquity: number;
  carryToAssets: number;
  carryToLiabilityEquity: number;
}) {
  const rowCount = Math.max(assetRows.length, liabilityEquityRows.length);
  const rows = Array.from({ length: rowCount }, (_, index) => ({
    asset: assetRows[index] ?? null,
    liabilityEquity: liabilityEquityRows[index] ?? null,
  }));

  return (
    <table className="bs-print-table">
      <thead>
        <tr>
          <th colSpan={2}>دارایی‌ها</th>
          <th colSpan={2}>بدهی‌ها و حقوق صاحبان سهام</th>
        </tr>
      </thead>
      <tbody>
        {showCarryForward && (
          <tr className="bs-carry-from">
            <td className="bs-label">نقل از صفحه قبل</td>
            <td className="bs-amount">{formatNumber(carryAssets)}</td>
            <td className="bs-label">نقل از صفحه قبل</td>
            <td className="bs-amount">{formatNumber(carryLiabilityEquity)}</td>
          </tr>
        )}
        {rows.map((pair, index) => (
          <tr key={`bs-print-row-${index}`}>
            {pair.asset ? (
              <>
                <td
                  className={`bs-label bs-${pair.asset.kind}`}
                  style={{ paddingInlineStart: `${6 + pair.asset.depth * 10}px` }}
                >
                  {pair.asset.kind === 'section' && <span className="bs-section-mark" />}
                  {pair.asset.label}
                </td>
                <td className={`bs-amount bs-${pair.asset.kind} ${pair.asset.tone ?? ''}`}>
                  {amount(pair.asset.value)}
                </td>
              </>
            ) : (
              <>
                <td className="bs-label bs-empty" />
                <td className="bs-amount bs-empty" />
              </>
            )}

            {pair.liabilityEquity ? (
              <>
                <td
                  className={`bs-label bs-${pair.liabilityEquity.kind}`}
                  style={{ paddingInlineStart: `${6 + pair.liabilityEquity.depth * 10}px` }}
                >
                  {pair.liabilityEquity.kind === 'section' && <span className="bs-section-mark" />}
                  {pair.liabilityEquity.label}
                </td>
                <td className={`bs-amount bs-${pair.liabilityEquity.kind} ${pair.liabilityEquity.tone ?? ''}`}>
                  {amount(pair.liabilityEquity.value)}
                </td>
              </>
            ) : (
              <>
                <td className="bs-label bs-empty" />
                <td className="bs-amount bs-empty" />
              </>
            )}
          </tr>
        ))}
        {showPageSubtotal && (
          <>
            <tr className="bs-page-subtotal">
              <td className="bs-label">جمع این صفحه</td>
              <td className="bs-amount">{formatNumber(pageAssets)}</td>
              <td className="bs-label">جمع این صفحه</td>
              <td className="bs-amount">{formatNumber(pageLiabilityEquity)}</td>
            </tr>
            <tr className="bs-carry-to">
              <td className="bs-label">نقل به صفحه بعد</td>
              <td className="bs-amount">{formatNumber(carryToAssets)}</td>
              <td className="bs-label">نقل به صفحه بعد</td>
              <td className="bs-amount">{formatNumber(carryToLiabilityEquity)}</td>
            </tr>
          </>
        )}
      </tbody>
    </table>
  );
}

export function BalanceSheetPrintView({
  report,
  fiscalYears,
  fiscalYearId,
  asOfDate,
  includeNonFinal,
  tenant,
  user,
  printDateTime,
}: Props) {
  const pages = useMemo(() => paginateBalanceSheetForPrint(report), [report]);
  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === fiscalYearId) ?? null;
  const tenantName = tenant?.name?.trim() || 'ریکار';
  const tenantInitial = tenantName.charAt(0);
  const tenantOfficialName = tenant?.legal_name?.trim() || tenantName;
  const identifiers = [
    tenant?.national_id ? `شناسه ملی: ${toFa(tenant.national_id)}` : null,
    tenant?.tax_id ? `کد اقتصادی: ${toFa(tenant.tax_id)}` : null,
  ].filter(Boolean);
  const reportDate = report.as_of_date || asOfDate;
  const printedAt = printDateTime || formatDateTime(new Date());
  const liabilityEquityTotal = getBalanceSheetLiabilityEquityTotal(report);

  return (
    <section className="balance-sheet-print" aria-hidden="true">
      <style>{`
        .balance-sheet-print { display: none; }

        @media print {
          body * { visibility: hidden !important; }
          .balance-sheet-print, .balance-sheet-print * { visibility: visible !important; }

          @page { size: A4 portrait; margin: 0; }

          html, body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .balance-sheet-print {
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

          .bs-print-page {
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

          .bs-print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          .bs-print-header {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            gap: 14px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--line);
          }

          .bs-print-brand {
            display: flex;
            align-items: center;
            gap: 9px;
          }

          .bs-print-logo {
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

          .bs-print-company {
            font-size: 12px;
            line-height: 1.5;
            font-weight: 900;
          }

          .bs-print-sub {
            margin-top: 1px;
            color: var(--ink-3);
            font-size: 8.5px;
            font-weight: 700;
          }

          .bs-print-title {
            text-align: center;
          }

          .bs-print-title h2 {
            margin: 0;
            color: var(--ink);
            font-size: 20px;
            line-height: 1.15;
            font-weight: 950;
          }

          .bs-print-date {
            text-align: left;
            direction: rtl;
          }

          .bs-print-date .label {
            color: var(--ink-3);
            font-size: 9px;
            font-weight: 800;
          }

          .bs-print-date .value {
            margin-top: 4px;
            color: var(--ink);
            font-size: 12px;
            font-weight: 900;
          }

          .bs-print-meta {
            margin-top: 9px;
            padding-bottom: 8px;
            display: flex;
            justify-content: flex-end;
            gap: 14px;
            color: var(--ink-2);
            border-bottom: 1px solid var(--line-soft);
            font-size: 9.5px;
            font-weight: 800;
          }

          .bs-print-summary {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0;
            margin-top: 9px;
            border: 1px solid var(--line);
            border-radius: 5px;
            overflow: hidden;
          }

          .bs-print-summary-box {
            min-height: 42px;
            padding: 7px 10px;
            border-left: 1px solid var(--line);
            background: #fff;
            color: var(--ink-3);
            font-size: 8.5px;
            font-weight: 800;
          }

          .bs-print-summary-box:last-child {
            border-left: 0;
          }

          .bs-print-summary-box strong {
            display: block;
            margin-top: 5px;
            color: var(--success);
            direction: ltr;
            text-align: right;
            font-size: 13px;
            font-weight: 950;
            font-feature-settings: "tnum";
          }

          .bs-print-table {
            width: 100%;
            margin-top: 10px;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 9.2px;
          }

          .bs-print-table th {
            padding: 7px 6px;
            text-align: right;
            color: var(--ink);
            background: #fff;
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            font-weight: 950;
          }

          .bs-print-table th:first-child {
            border-left: 1px solid var(--line);
          }

          .bs-print-table td {
            padding: 5.5px 6px;
            border-bottom: 1px solid var(--line-soft);
            vertical-align: middle;
            color: var(--ink);
            font-weight: 700;
          }

          .bs-print-table tbody tr:nth-child(even):not(.bs-carry) td {
            background: #fbfcfe;
          }

          .bs-print-table td:nth-child(2) {
            border-left: 1px solid var(--line);
          }

          .bs-print-table .bs-label {
            width: 31%;
            text-align: right;
            white-space: normal;
          }

          .bs-print-table .bs-amount {
            width: 19%;
            text-align: left;
            direction: ltr;
            white-space: nowrap;
            color: #1d4ed8;
            font-weight: 900;
            font-feature-settings: "tnum";
          }

          .bs-print-table .bs-section {
            padding-top: 7px;
            color: var(--ink);
            background: #fff !important;
            border-bottom-color: var(--line);
            font-size: 9.6px;
            font-weight: 950;
          }

          .bs-section-mark {
            display: inline-block;
            width: 3px;
            height: 11px;
            margin-left: 5px;
            vertical-align: -2px;
            border-radius: 2px;
            background: var(--accent);
          }

          .bs-print-table .bs-subtotal {
            background: #f8fafc !important;
            border-top: 1px solid var(--line);
            font-weight: 950;
          }

          .bs-print-table .bs-total {
            background: #f1f5f9 !important;
            border-top: 1px solid var(--ink);
            border-bottom: 1px solid var(--ink);
            color: var(--ink);
            font-size: 9.6px;
            font-weight: 950;
          }

          .bs-print-table .bs-carry-from td {
            background: #fff7ed !important;
            border-top: 1px solid var(--ink-2);
            border-bottom: 1px dashed var(--line);
            color: var(--ink);
            font-weight: 900;
          }

          .bs-print-table .bs-page-subtotal td {
            background: #f8fafc !important;
            border-top: 1px dashed var(--ink-2);
            font-weight: 800;
            font-size: 9.4px;
            color: var(--ink-2);
          }

          .bs-print-table .bs-carry-to td {
            background: #eff6ff !important;
            border-top: 1px dashed var(--line);
            border-bottom: 1px solid var(--ink-2);
            font-weight: 900;
            font-size: 9.8px;
          }

          .bs-print-table .bs-carry td {
            background: #eef2f7 !important;
            border-top: 1px solid var(--line);
            border-bottom: 1px solid var(--line);
            color: var(--ink);
            font-weight: 950;
          }

          .bs-print-table .success {
            color: var(--success);
          }

          .bs-print-table .danger {
            color: var(--danger);
          }

          .bs-print-table .bs-empty {
            background: #fff !important;
          }

          .bs-print-spacer {
            flex: 1;
          }

          .bs-cont-note {
            margin-top: 6px;
            text-align: center;
            font-size: 9px;
            color: var(--ink-3);
            font-weight: 700;
            padding: 4px;
            border: 1px dashed var(--line);
            border-radius: 5px;
          }

          .bs-print-footer {
            margin-top: 10px;
            padding-top: 8px;
            border-top: 1px solid var(--line);
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: var(--ink-3);
            font-size: 8.8px;
            font-weight: 750;
          }

          .bs-print-footer b {
            color: var(--ink-2);
            font-weight: 900;
          }
        }
      `}</style>

      {pages.map((page, index) => (
        <div className="bs-print-page" key={`balance-sheet-print-page-${index + 1}`}>
          <header className="bs-print-header">
            <div className="bs-print-brand">
              <div className="bs-print-logo">{tenantInitial}</div>
              <div>
                <div className="bs-print-company">{tenantName}</div>
                <div className="bs-print-sub">
                  {tenantOfficialName}
                  {identifiers.length > 0 ? ` · ${identifiers.join(' · ')}` : ''}
                </div>
              </div>
            </div>

            <div className="bs-print-title">
              <h2>ترازنامه</h2>
            </div>

            <div className="bs-print-date">
              <div className="label">تا تاریخ</div>
              <div className="value">{formatIsoJalali(reportDate, DASH)}</div>
            </div>
          </header>

          <div className="bs-print-meta">
            <span>سال مالی: {selectedFiscalYear?.name ?? DASH}</span>
            <span>وضعیت: {report.is_balanced ? 'تراز' : 'نامتوازن'}</span>
            <span>{statusLabel(includeNonFinal)}</span>
          </div>

          <div className="bs-print-summary">
            <SummaryBox label="جمع دارایی‌ها" value={report.total_assets} />
            <SummaryBox label="جمع بدهی‌ها" value={report.total_liabilities} />
            <SummaryBox
              label="حقوق صاحبان سهام"
              value={Number(report.total_equity) + Number(report.net_income_of_period)}
            />
          </div>

          <BalanceSheetPrintTable
            assetRows={page.assetRows}
            liabilityEquityRows={page.liabilityEquityRows}
            showCarryForward={index > 0}
            carryAssets={page.carryForward.assets}
            carryLiabilityEquity={page.carryForward.liabilityEquity}
            showPageSubtotal={index < pages.length - 1}
            pageAssets={page.pageTotals.assets}
            pageLiabilityEquity={page.pageTotals.liabilityEquity}
            carryToAssets={page.carryToNext.assets}
            carryToLiabilityEquity={page.carryToNext.liabilityEquity}
          />

          {index < pages.length - 1 && (
            <div className="bs-cont-note">ادامه دارد ←</div>
          )}

          <div className="bs-print-spacer" />

          <footer className="bs-print-footer">
            <span>صفحه {toFa(index + 1)} از {toFa(pages.length)}</span>
            <span><b>کاربر:</b> {user?.full_name?.trim() || DASH}</span>
            <span><b>چاپ:</b> {toFa(printedAt)}</span>
            <span><b>جمع دو طرف:</b> {formatNumber(report.total_assets)} / {formatNumber(liabilityEquityTotal)}</span>
          </footer>
        </div>
      ))}
    </section>
  );
}
