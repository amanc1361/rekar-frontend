'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui';
import { floatingTrialBalanceXlsxUrl } from '@/features/accounting/api';
import { downloadReportXlsx } from '@/features/reports/downloadXlsx';
import { ReportFilterBar, ReportFilterField, reportSelectClass, type ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { floatingTrialBalanceAction } from '@/features/accounting/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { FiscalYearAccounting, LedgerAccount, TafsiliType, FloatingTBReport } from '@/types/api';

/** نوع تفصیلی: رشته‌ی خالی = همه‌ی انواع */
const typeParam = (v: string) => (v === '' ? null : Number(v));

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tafsiliTypes: TafsiliType[];
};

/**
 * تراز تفصیلی شناور — همان قالب ۶ ستونی تراز، به تفکیک تفصیلی (مشتری/پروژه/مرکز هزینه).
 * کلیک روی هر تفصیلی → دفتر معین همان حساب/تفصیلی.
 */
export function FloatingTrialBalanceClient({ tenantId, fiscalYears, tafsiliTypes }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [filter, setFilter] = useState<ReportFilterValue>({
    fiscalYearId: activeFY?.id ?? fiscalYears[0]?.id ?? '',
    fromDate: '', toDate: '', includeNonFinal: false, includeFinal: true,
  });
  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [dimensionTypeId, setDimensionTypeId] = useState<string>('');
  const [report, setReport] = useState<FloatingTBReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyWithBalance, setOnlyWithBalance] = useState(true);
  const [pending, startTransition] = useTransition();

  const toFilter = () => ({
    fiscal_year_id: filter.fiscalYearId,
    from_date: filter.fromDate || undefined,
    to_date: filter.toDate || undefined,
    include_non_final: filter.includeNonFinal,
    from_doc: filter.fromDoc ? Number(filter.fromDoc) : undefined,
    to_doc: filter.toDoc ? Number(filter.toDoc) : undefined,
  });

  const apply = () => {
    setError(null);
    startTransition(async () => {
      const res = await floatingTrialBalanceAction(tenantId, toFilter(), typeParam(dimensionTypeId), account?.id ?? null);
      if (res.status === 'success') setReport(res.data);
      else setError(res.message ?? 'خطا');
    });
  };

  const download = () => {
    void downloadReportXlsx(floatingTrialBalanceXlsxUrl(toFilter(), typeParam(dimensionTypeId), account?.id ?? null), tenantId).catch((e) => setError(e instanceof Error ? e.message : 'دریافت خروجی اکسل ناموفق بود'));
  };

  const amt = (v: string) => (Number(v) > 0 ? formatNumber(v) : '—');
  const rows = (report?.rows ?? []).filter((r) => !onlyWithBalance || Number(r.closing_balance_debit) > 0 || Number(r.closing_balance_credit) > 0);

  return (
    <div className="space-y-4">
      <ReportFilterBar
        fiscalYears={fiscalYears} showDocRange value={filter} onChange={setFilter}
        onApply={apply} onDownload={download} pending={pending}
      >
        <ReportFilterField className="w-24" label="نوع تفصیلی" htmlFor="ftb_dim" required>
          <select
            id="ftb_dim" value={dimensionTypeId} onChange={(e) => setDimensionTypeId(e.target.value)}
            className={reportSelectClass}
          >
            <option value="">همه‌ی انواع</option>
            {tafsiliTypes.filter((t) => t.id !== 0).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </ReportFilterField>
        <ReportFilterField className="w-40" label="سرفصل معین (اختیاری)" htmlFor="ftb_account">
          <AccountPicker tenantId={tenantId} value={account} onChange={setAccount} postableOnly={true} placeholder="همه‌ی سرفصل‌ها" />
        </ReportFilterField>
      </ReportFilterBar>

      {error && <Alert variant="danger">{error}</Alert>}

      {report && (
        <>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-xs text-[var(--text-tertiary)]">
              {toFa(rows.length)} تفصیلی — {report.tafsili_type_name}
              {report.account_code ? ` — ${report.account_code} ${report.account_name}` : ' — همه‌ی سرفصل‌ها'}
            </p>
            <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer select-none">
              <input type="checkbox" checked={onlyWithBalance} onChange={(e) => setOnlyWithBalance(e.target.checked)} className="w-4 h-4" />
              فقط تفصیلی‌های با مانده
            </label>
          </div>

          <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr className="border-b border-[var(--border-primary)]">
                  <th rowSpan={2} className="px-3 py-2 text-start w-24 align-bottom">کد</th>
                  <th rowSpan={2} className="px-3 py-2 text-start align-bottom">{report.tafsili_type_name}</th>
                  <th colSpan={2} className="px-3 py-1.5 text-center border-s border-[var(--border-primary)]">مانده اول دوره</th>
                  <th colSpan={2} className="px-3 py-1.5 text-center border-s border-[var(--border-primary)]">گردش دوره</th>
                  <th colSpan={2} className="px-3 py-1.5 text-center border-s border-[var(--border-primary)] font-semibold text-[var(--text-secondary)]">مانده پایان دوره</th>
                </tr>
                <tr className="border-b border-[var(--border-primary)] text-[var(--text-tertiary)]">
                  {[0, 1, 2].map((k) => (
                    <FragmentHeader key={k} />
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan={8} className="p-12 text-center text-sm text-[var(--text-tertiary)]">تفصیلی‌ای با گردش پیدا نشد</td></tr>
                ) : rows.map((r) => (
                  <tr key={r.floating_sub_id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{r.floating_sub_code}</td>
                    <td className="px-3 py-2 text-[var(--text-primary)]">
                      {report.account_id ? (
                        <Link
                          href={`/tenants/${tenantId}/accounting/reports/subsidiary-ledger?account=${report.account_id}&dim=${report.tafsili_type ?? ''}&fy=${filter.fiscalYearId}`}
                          className="hover:text-[var(--color-brand-600)] hover:underline underline-offset-2"
                          title="مشاهده دفتر معین"
                        >{r.floating_sub_name}</Link>
                      ) : r.floating_sub_name}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{amt(r.opening_balance_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{amt(r.opening_balance_credit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{amt(r.period_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{amt(r.period_credit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)] font-medium">{amt(r.closing_balance_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums font-medium">{amt(r.closing_balance_credit)}</td>
                  </tr>
                ))}
              </tbody>
              {rows.length > 0 && (
                <tfoot className="bg-[var(--bg-secondary)] font-semibold">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 text-end text-xs">جمع کل</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total_opening_balance_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_opening_balance_credit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total_period_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_period_credit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total_closing_balance_debit)}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{formatNumber(report.total_closing_balance_credit)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function FragmentHeader() {
  return (
    <>
      <th className="px-3 py-1.5 text-end border-s border-[var(--border-primary)]">بدهکار</th>
      <th className="px-3 py-1.5 text-end">بستانکار</th>
    </>
  );
}
