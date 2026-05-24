'use client';

import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { PrintableReportShell, ReportSheet } from '@/features/accounting/components/PrintableReportShell';
import { ReportToolbar } from '@/features/accounting/components/ReportToolbar';
import { exportPersianExcel } from '@/features/accounting/components/reportExport';
import { paginateReportRows } from '@/features/accounting/components/reportPagination';
import { trialBalanceAction } from '@/features/accounting/actions';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, TrialBalanceReport } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenantName?: string | null;
  tenantSubtitle?: string | null;
};

export function TrialBalanceClient({ tenantId, fiscalYears, tenantName, tenantSubtitle }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [filter, setFilter] = useState<ReportFilterValue>({
    fiscalYearId: activeFY?.id ?? fiscalYears[0]?.id ?? '',
    fromDate: '',
    toDate: '',
    includeNonFinal: false,
  });

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<TrialBalanceReport | null>(null);

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await trialBalanceAction(tenantId, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
      });
      if (result.status === 'success') {
        setReport(result.data);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  const selectedFiscalYear = fiscalYears.find((fy) => fy.id === filter.fiscalYearId);
  const periodText = [
    selectedFiscalYear?.name,
    filter.fromDate ? `از ${formatIsoJalali(filter.fromDate)}` : null,
    filter.toDate ? `تا ${formatIsoJalali(filter.toDate)}` : null,
  ].filter(Boolean).join(' - ');
  const pages = report ? paginateReportRows(report.rows, 28, (row) => ({
    openingDebit: Number(row.opening_debit),
    openingCredit: Number(row.opening_credit),
    periodDebit: Number(row.period_debit),
    periodCredit: Number(row.period_credit),
    closingDebit: Number(row.closing_debit),
    closingCredit: Number(row.closing_credit),
  })) : [];

  const download = () => {
    exportPersianExcel({
      fileName: `تراز آزمایشی ${selectedFiscalYear?.name ?? ''}`,
      sheetName: 'تراز آزمایشی',
      metadata: [
        ['نام شرکت', tenantName ?? ''],
        ['عنوان گزارش', 'تراز آزمایشی'],
        ['دوره مالی', periodText],
        ['تاریخ چاپ', formatIsoJalali(new Date().toISOString().slice(0, 10))],
      ],
      tables: [{
        headers: ['کد', 'نام حساب', 'افتتاحیه بدهکار', 'افتتاحیه بستانکار', 'دوره بدهکار', 'دوره بستانکار', 'اختتامیه بدهکار', 'اختتامیه بستانکار'],
        rows: report?.rows.map((row) => [
          row.account_code,
          row.account_name,
          Number(row.opening_debit),
          Number(row.opening_credit),
          Number(row.period_debit),
          Number(row.period_credit),
          Number(row.closing_debit),
          Number(row.closing_credit),
        ]) ?? [],
      }, ...(report ? [{
        title: 'جمع کل',
        headers: ['افتتاحیه بدهکار', 'افتتاحیه بستانکار', 'دوره بدهکار', 'دوره بستانکار', 'اختتامیه بدهکار', 'اختتامیه بستانکار'],
        rows: [[
          Number(report.total_opening_debit),
          Number(report.total_opening_credit),
          Number(report.total_period_debit),
          Number(report.total_period_credit),
          Number(report.total_closing_debit),
          Number(report.total_closing_credit),
        ]],
      }] : [])],
    });
  };

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        pending={pending}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      {report && (
        <>
          {!report.is_balanced && (
            <Alert variant="warning">
              <p className="text-sm">
                <strong>هشدار:</strong> تراز موازن نیست — مجموع بدهکار با بستانکار برابر نیست.
              </p>
            </Alert>
          )}

          <ReportToolbar onExport={download} exportDisabled={!report} />

          <PrintableReportShell
            tenantName={tenantName}
            tenantSubtitle={tenantSubtitle}
            reportTitle="تراز آزمایشی"
            periodText={periodText}
            metadata={[
              { label: 'وضعیت اسناد', value: filter.includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد قطعی' },
            ]}
          >
            {(pages.length > 0 ? pages : [{ rows: report.rows, pageNumber: 1, previousTotal: {}, pageTotal: {}, cumulativeTotal: {} }]).map((page) => (
            <ReportSheet
              key={page.pageNumber}
              tenantName={tenantName}
              tenantSubtitle={tenantSubtitle}
              reportTitle="تراز آزمایشی"
              periodText={periodText}
              pageLabel={`صفحه ${toFa(page.pageNumber)} از ${toFa(Math.max(pages.length, 1))}`}
              metadata={[
                { label: 'وضعیت اسناد', value: filter.includeNonFinal ? 'شامل اسناد موقت' : 'فقط اسناد قطعی' },
              ]}
            >
            <div className="overflow-x-auto">
            <table className="report-table w-full border-collapse text-sm print:text-[11px]">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr className="border-b border-[var(--border-primary)]">
                  <th className="px-3 py-2 text-start w-24">کد</th>
                  <th className="px-3 py-2 text-start">نام حساب</th>
                  <th colSpan={2} className="px-3 py-2 text-center border-s border-[var(--border-primary)]">افتتاحیه</th>
                  <th colSpan={2} className="px-3 py-2 text-center border-s border-[var(--border-primary)]">دوره</th>
                  <th colSpan={2} className="px-3 py-2 text-center border-s border-[var(--border-primary)]">اختتامیه</th>
                </tr>
                <tr className="border-b border-[var(--border-primary)] text-[var(--text-tertiary)]">
                  <th></th>
                  <th></th>
                  <th className="px-3 py-2 text-end border-s border-[var(--border-primary)]">بدهکار</th>
                  <th className="px-3 py-2 text-end">بستانکار</th>
                  <th className="px-3 py-2 text-end border-s border-[var(--border-primary)]">بدهکار</th>
                  <th className="px-3 py-2 text-end">بستانکار</th>
                  <th className="px-3 py-2 text-end border-s border-[var(--border-primary)]">بدهکار</th>
                  <th className="px-3 py-2 text-end">بستانکار</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-sm text-[var(--text-tertiary)]">
                      هیچ حسابی با گردش پیدا نشد
                    </td>
                  </tr>
                ) : (
                  <>
                  {page.pageNumber > 1 && (
                    <SummaryRow label="جمع منتقل از صفحه قبل" totals={page.previousTotal} />
                  )}
                  {page.rows.map((row) => (
                  <tr key={row.account_id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                      {row.account_code}
                    </td>
                    <td className="px-3 py-2 text-[var(--text-primary)] truncate max-w-xs">{row.account_name}</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">
                      {Number(row.opening_debit) > 0 ? formatNumber(row.opening_debit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {Number(row.opening_credit) > 0 ? formatNumber(row.opening_credit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">
                      {Number(row.period_debit) > 0 ? formatNumber(row.period_debit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {Number(row.period_credit) > 0 ? formatNumber(row.period_credit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">
                      {Number(row.closing_debit) > 0 ? formatNumber(row.closing_debit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {Number(row.closing_credit) > 0 ? formatNumber(row.closing_credit) : '—'}
                    </td>
                  </tr>
                  ))}
                  <SummaryRow label="جمع این صفحه" totals={page.pageTotal} />
                  <SummaryRow label="جمع تا پایان این صفحه" totals={page.cumulativeTotal} />
                  </>
                )}
              </tbody>
              {report.rows.length > 0 && page.pageNumber === pages.length && (
                <tfoot className="bg-[var(--bg-secondary)] font-medium">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 text-end text-xs">جمع کل</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total_opening_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_opening_credit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total_period_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_period_credit)}</td>
                    <td className={cn(
                      'px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]',
                      report.is_balanced ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    )}>
                      {formatNumber(report.total_closing_debit)}
                    </td>
                    <td className={cn(
                      'px-3 py-2 text-end tabular-nums',
                      report.is_balanced ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    )}>
                      {formatNumber(report.total_closing_credit)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          </ReportSheet>
          ))}
          </PrintableReportShell>

          <p className="text-xs text-[var(--text-tertiary)]">
            {toFa(report.rows.length)} حساب با گردش
          </p>
        </>
      )}
    </div>
  );
}

function SummaryRow({ label, totals }: { label: string; totals: Record<string, number> }) {
  return (
    <tr className="border-y border-slate-300 bg-slate-50 font-bold">
      <td colSpan={2} className="px-3 py-2 text-end text-xs">{label}</td>
      <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(totals.openingDebit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.openingCredit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(totals.periodDebit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.periodCredit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(totals.closingDebit ?? 0)}</td>
      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(totals.closingCredit ?? 0)}</td>
    </tr>
  );
}
