'use client';

import { useState, useTransition } from 'react';
import { Alert } from '@/components/ui';
import { defaultReportFilter, ReportFilterBar, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { trialBalanceAction } from '@/features/accounting/actions';
import { trialBalanceXlsxUrl } from '@/features/accounting/api';
import { formatDateTime, formatNumber, toFa, cn } from '@/lib/utils';
import type {
  FiscalYearAccounting, Tenant, TrialBalanceReport, User,
} from '@/types/api';
import { TrialBalancePrintView } from './TrialBalancePrintView';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
};

export function TrialBalanceClient({
  tenantId, fiscalYears, tenant, user,
}: Props) {
  const [filter, setFilter] = useState<ReportFilterValue>(() => defaultReportFilter(fiscalYears));

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<TrialBalanceReport | null>(null);
  const [appliedFilter, setAppliedFilter] = useState<ReportFilterValue | null>(null);
  const [appliedLevel, setAppliedLevel] = useState<number>(0);
  const [printDateTime, setPrintDateTime] = useState('');
  const [level, setLevel] = useState<number>(0); // ۰=تفصیلی(همه)، ۱=کل، ۲=معین
  const [columns, setColumns] = useState<2 | 4 | 6>(6); // تعداد ستون تراز
  const [onlyWithBalance, setOnlyWithBalance] = useState(false); // پنهان‌کردن حساب‌های با گردش ولی مانده‌ی صفر

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const result = await trialBalanceAction(tenantId, {
        fiscal_year_id: filter.fiscalYearId,
        from_date: filter.fromDate || undefined,
        to_date: filter.toDate || undefined,
        include_non_final: filter.includeNonFinal,
        include_final: filter.includeFinal,
        level: level > 0 ? level : undefined,
      });
      if (result.status === 'success') {
        setReport(result.data);
        setAppliedFilter({ ...filter });
        setAppliedLevel(level);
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
      include_final: filter.includeFinal,
      level: level > 0 ? level : undefined,
    });
    window.open(url, '_blank');
  };

  const print = () => {
    if (!report) return;
    setPrintDateTime(formatDateTime(new Date()));
    window.dispatchEvent(new Event('rekar:print-request'));
  };

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears}
        value={filter}
        onChange={setFilter}
        onApply={apply}
        onDownload={download}
        onPrint={print}
        printDisabled={!report}
        pending={pending}
      />

      {/* انتخاب سطح و نوع تراز */}
      <div className="flex items-center gap-x-6 gap-y-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-sm text-[var(--text-secondary)]">سطح تراز:</span>
          <div className="inline-flex rounded-lg border border-[var(--border-primary)] overflow-hidden">
            {[
              { v: 1, label: 'کل' },
              { v: 2, label: 'معین' },
              { v: 0, label: 'تفصیلی' },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => {
                  setLevel(opt.v);
                  if (opt.v !== appliedLevel) {
                    setReport(null);
                    setAppliedFilter(null);
                  }
                }}
                className={`px-4 py-1.5 text-sm transition-colors ${
                  level === opt.v
                    ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* نوع تراز (تعداد ستون) — نمایشی، نیازی به اعمال مجدد ندارد */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-[var(--text-secondary)]">نوع تراز:</span>
          <div className="inline-flex rounded-lg border border-[var(--border-primary)] overflow-hidden">
            {[
              { v: 2 as const, label: '۲ ستونی' },
              { v: 4 as const, label: '۴ ستونی' },
              { v: 6 as const, label: '۶ ستونی' },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setColumns(opt.v)}
                className={`px-4 py-1.5 text-sm transition-colors ${
                  columns === opt.v
                    ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs text-[var(--text-tertiary)]">
          (پس از تغییر سطح، دوباره «نمایش» را بزنید)
        </span>
      </div>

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
                  {columns >= 6 && (
                    <th colSpan={2} className="px-3 py-2 text-center border-s border-[var(--border-primary)]">افتتاحیه</th>
                  )}
                  {columns >= 4 && (
                    <th colSpan={2} className="px-3 py-2 text-center border-s border-[var(--border-primary)]">دوره</th>
                  )}
                  <th colSpan={2} className="px-3 py-2 text-center border-s border-[var(--border-primary)]">اختتامیه</th>
                </tr>
                <tr className="border-b border-[var(--border-primary)] text-[var(--text-tertiary)]">
                  <th></th>
                  <th></th>
                  {columns >= 6 && (
                    <>
                      <th className="px-3 py-2 text-end border-s border-[var(--border-primary)]">بدهکار</th>
                      <th className="px-3 py-2 text-end">بستانکار</th>
                    </>
                  )}
                  {columns >= 4 && (
                    <>
                      <th className="px-3 py-2 text-end border-s border-[var(--border-primary)]">بدهکار</th>
                      <th className="px-3 py-2 text-end">بستانکار</th>
                    </>
                  )}
                  <th className="px-3 py-2 text-end border-s border-[var(--border-primary)]">بدهکار</th>
                  <th className="px-3 py-2 text-end">بستانکار</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={columns + 2} className="p-12 text-center text-sm text-[var(--text-tertiary)]">
                      هیچ حسابی با گردش پیدا نشد
                    </td>
                  </tr>
                ) : report.rows.filter((row) => !onlyWithBalance || Number(row.closing_balance_debit) > 0 || Number(row.closing_balance_credit) > 0).map((row) => (
                  <tr key={row.account_id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                      {row.account_code}
                    </td>
                    <td className="px-3 py-2 text-[var(--text-primary)] truncate max-w-xs">{row.account_name}</td>
                    {columns >= 6 && (
                      <>
                        <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">
                          {Number(row.opening_balance_debit) > 0 ? formatNumber(row.opening_balance_debit) : '—'}
                        </td>
                        <td className="px-3 py-2 text-end tabular-nums">
                          {Number(row.opening_balance_credit) > 0 ? formatNumber(row.opening_balance_credit) : '—'}
                        </td>
                      </>
                    )}
                    {columns >= 4 && (
                      <>
                        <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">
                          {Number(row.period_debit) > 0 ? formatNumber(row.period_debit) : '—'}
                        </td>
                        <td className="px-3 py-2 text-end tabular-nums">
                          {Number(row.period_credit) > 0 ? formatNumber(row.period_credit) : '—'}
                        </td>
                      </>
                    )}
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">
                      {Number(row.closing_balance_debit) > 0 ? formatNumber(row.closing_balance_debit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {Number(row.closing_balance_credit) > 0 ? formatNumber(row.closing_balance_credit) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
              {report.rows.length > 0 && (
                <tfoot className="bg-[var(--bg-secondary)] font-medium">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 text-end text-xs">جمع کل</td>
                    {columns >= 6 && (
                      <>
                        <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total_opening_balance_debit)}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_opening_balance_credit)}</td>
                      </>
                    )}
                    {columns >= 4 && (
                      <>
                        <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total_period_debit)}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_period_credit)}</td>
                      </>
                    )}
                    <td className={cn(
                      'px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]',
                      report.is_balanced ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    )}>
                      {formatNumber(report.total_closing_balance_debit)}
                    </td>
                    <td className={cn(
                      'px-3 py-2 text-end tabular-nums',
                      report.is_balanced ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    )}>
                      {formatNumber(report.total_closing_balance_credit)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          <p className="text-xs text-[var(--text-tertiary)]">
            {toFa(report.rows.length)} حساب با گردش
          </p>

          <TrialBalancePrintView
            report={report}
            columns={columns}
            level={appliedLevel}
            filter={appliedFilter ?? filter}
            fiscalYears={fiscalYears}
            tenant={tenant}
            user={user}
            printDateTime={printDateTime}
          />
        </>
      )}
    </div>
  );
}
