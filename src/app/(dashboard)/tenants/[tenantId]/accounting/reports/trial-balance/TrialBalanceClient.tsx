'use client';

import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui';
import { ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { trialBalanceAction } from '@/features/accounting/actions';
import { trialBalanceXlsxUrl } from '@/features/accounting/api';
import { formatNumber, toFa, cn } from '@/lib/utils';
import type { FiscalYearAccounting, TrialBalanceReport } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
};

export function TrialBalanceClient({ tenantId, fiscalYears }: Props) {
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

  const download = () => {
    const url = trialBalanceXlsxUrl({
      fiscal_year_id: filter.fiscalYearId,
      from_date: filter.fromDate || undefined,
      to_date: filter.toDate || undefined,
      include_non_final: filter.includeNonFinal,
    });
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        onDownload={download}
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

          <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full text-sm">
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
                ) : report.rows.map((row) => (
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
              </tbody>
              {report.rows.length > 0 && (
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

          <p className="text-xs text-[var(--text-tertiary)]">
            {toFa(report.rows.length)} حساب با گردش
          </p>
        </>
      )}
    </div>
  );
}
