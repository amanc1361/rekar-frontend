'use client';

import { useState, useTransition } from 'react';
import { FileSpreadsheet, Search } from 'lucide-react';
import { Alert, Button, FormField } from '@/components/ui';
import { agingXlsxUrl } from '@/features/accounting/api';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { agingAction } from '@/features/accounting/actions';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { todayIsoDate } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, LedgerAccount, DimensionType, AgingReport } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  dimensionTypes: DimensionType[];
};

/**
 * سن مطالبات (بدهکاران) / سن بدهی‌ها (بستانکاران) — روی سرفصل و تفصیلی.
 * بازه‌ها: جاری ۰-۳۰ | ۳۱-۶۰ | ۶۱-۹۰ | ۹۱-۱۸۰ | بیش از ۱۸۰ روز.
 */
export function AgingClient({ tenantId, fiscalYears, dimensionTypes }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fyId, setFyId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [direction, setDirection] = useState<'receivable' | 'payable'>('receivable');
  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [dimensionTypeId, setDimensionTypeId] = useState<string>(dimensionTypes[0]?.id ?? '');
  const [asOfDate, setAsOfDate] = useState<string>(todayIsoDate());
  const [includeNonFinal, setIncludeNonFinal] = useState(false);
  const [report, setReport] = useState<AgingReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const apply = () => {
    if (!account || !dimensionTypeId || !fyId) { setError('سرفصل، نوع تفصیلی و سال مالی را انتخاب کنید'); return; }
    setError(null);
    startTransition(async () => {
      const res = await agingAction(tenantId, fyId, account.id, dimensionTypeId, asOfDate, direction, includeNonFinal);
      if (res.status === 'success') setReport(res.data);
      else setError(res.message ?? 'خطا');
    });
  };

  const download = () => {
    if (!account || !dimensionTypeId) return;
    window.open(agingXlsxUrl(fyId, account.id, dimensionTypeId, asOfDate, direction), '_blank');
  };

  const amt = (v: string) => (Number(v) > 0 ? formatNumber(v) : '—');
  // رنگ بازه بر اساس سن (هرچه قدیمی‌تر، هشدار بیشتر)
  const bucketTone = (i: number, n: number) => {
    if (i === 0) return 'text-[var(--text-primary)]';
    if (i >= n - 1) return 'text-[var(--danger)] font-medium';
    if (i >= n - 2) return 'text-[var(--warning)]';
    return 'text-[var(--text-secondary)]';
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4 space-y-4">
        {/* جهت */}
        <div className="inline-flex rounded-lg border border-[var(--border-primary)] overflow-hidden">
          {([['receivable', 'سن مطالبات (بدهکاران)'], ['payable', 'سن بدهی‌ها (بستانکاران)']] as const).map(([v, label]) => (
            <button
              key={v} type="button" onClick={() => setDirection(v)}
              className={cn('px-4 py-2 text-sm transition-colors', direction === v ? 'bg-[var(--color-brand-600)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]')}
            >{label}</button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField label="سال مالی" htmlFor="ag_fy" required>
            <select id="ag_fy" value={fyId} onChange={(e) => setFyId(e.target.value)}
              className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]">
              {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </FormField>
          <FormField label={direction === 'receivable' ? 'سرفصل بدهکاران' : 'سرفصل بستانکاران'} htmlFor="ag_account" required>
            <AccountPicker tenantId={tenantId} value={account} onChange={setAccount} postableOnly={true}
              placeholder={direction === 'receivable' ? 'مثلاً بدهکاران تجاری' : 'مثلاً بستانکاران تجاری'} />
          </FormField>
          <FormField label="نوع تفصیلی" htmlFor="ag_dim" required>
            <select id="ag_dim" value={dimensionTypeId} onChange={(e) => setDimensionTypeId(e.target.value)}
              className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]">
              {dimensionTypes.length === 0 && <option value="">— تفصیلی ندارید —</option>}
              {dimensionTypes.map((dt) => <option key={dt.id} value={dt.id}>{dt.name}</option>)}
            </select>
          </FormField>
          <FormField label="به تاریخ" htmlFor="ag_asof" required>
            <JalaliDateInput id="ag_asof" value={asOfDate} onChange={setAsOfDate} />
          </FormField>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer select-none">
            <input type="checkbox" checked={includeNonFinal} onChange={(e) => setIncludeNonFinal(e.target.checked)} className="w-4 h-4" />
            شامل اسناد موقت
          </label>
          <div className="flex items-center gap-2">
            <Button variant="primary" onClick={apply} loading={pending} iconStart={<Search size={14} />}>نمایش گزارش</Button>
            <Button variant="outline" onClick={download} disabled={!report} iconStart={<FileSpreadsheet size={14} />}>Excel</Button>
          </div>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {report && (
        <>
          <p className="text-xs text-[var(--text-tertiary)]">
            {toFa(report.rows.length)} {report.dimension_type} با مانده‌ی باز — {report.account_code} {report.account_name} — به تاریخ {report.as_of_date}
          </p>
          <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr className="border-b border-[var(--border-primary)]">
                  <th className="px-3 py-2 text-start w-24">کد</th>
                  <th className="px-3 py-2 text-start">{report.dimension_type}</th>
                  <th className="px-3 py-2 text-end border-s border-[var(--border-primary)] font-semibold text-[var(--text-secondary)]">مانده</th>
                  {report.bucket_labels.map((l) => (
                    <th key={l} className="px-3 py-2 text-end border-s border-[var(--border-primary)] whitespace-nowrap">{l}</th>
                  ))}
                  <th className="px-3 py-2 text-end border-s border-[var(--border-primary)]">قدیمی‌ترین</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.length === 0 ? (
                  <tr><td colSpan={4 + report.bucket_labels.length} className="p-12 text-center text-sm text-[var(--text-tertiary)]">مانده‌ی بازی وجود ندارد</td></tr>
                ) : report.rows.map((r) => (
                  <tr key={r.floating_sub_id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{r.floating_sub_code}</td>
                    <td className="px-3 py-2 text-[var(--text-primary)]">{r.floating_sub_name}</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)] font-medium">{formatNumber(r.balance)}</td>
                    {r.buckets.map((b, i) => (
                      <td key={i} className={cn('px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]', bucketTone(i, r.buckets.length))}>{amt(b)}</td>
                    ))}
                    <td className={cn('px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)] text-xs', r.oldest_days > 90 ? 'text-[var(--danger)]' : 'text-[var(--text-tertiary)]')}>
                      {toFa(r.oldest_days)} روز
                    </td>
                  </tr>
                ))}
              </tbody>
              {report.rows.length > 0 && (
                <tfoot className="bg-[var(--bg-secondary)] font-semibold">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 text-end text-xs">جمع کل</td>
                    <td className="px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]">{formatNumber(report.total)}</td>
                    {report.bucket_totals.map((b, i) => (
                      <td key={i} className={cn('px-3 py-2 text-end tabular-nums border-s border-[var(--border-primary)]', bucketTone(i, report.bucket_totals.length))}>{amt(b)}</td>
                    ))}
                    <td className="border-s border-[var(--border-primary)]" />
                  </tr>
                  <tr className="text-xs font-normal text-[var(--text-tertiary)]">
                    <td colSpan={3} className="px-3 py-1.5 text-end">درصد از کل</td>
                    {report.bucket_totals.map((b, i) => {
                      const t = Number(report.total); const p = t > 0 ? (Number(b) / t) * 100 : 0;
                      return <td key={i} className="px-3 py-1.5 text-end tabular-nums border-s border-[var(--border-primary)]">{p > 0 ? `${formatNumber(p.toFixed(1))}٪` : '—'}</td>;
                    })}
                    <td className="border-s border-[var(--border-primary)]" />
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
