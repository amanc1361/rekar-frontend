'use client';

import { useState, useTransition } from 'react';
import { FileSpreadsheet, Search } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import {
  ReportFilterActions, ReportFilterCheck, ReportFilterField, ReportFilterShell, reportSelectClass,
} from '@/features/accounting/components/ReportFilterBar';
import { agingXlsxUrl } from '@/features/accounting/api';
import { downloadReportXlsx } from '@/features/reports/downloadXlsx';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { agingAction } from '@/features/accounting/actions';
import { formatNumber, toFa, cn } from '@/lib/utils';
import { todayIsoDate } from '@/lib/utils/jalali';
import type { FiscalYearAccounting, LedgerAccount, TafsiliType, AgingReport } from '@/types/api';

/** نوع تفصیلی: رشته‌ی خالی = همه‌ی انواع */
const typeParam = (v: string) => (v === '' ? null : Number(v));

type Props = {
  initialDirection: 'receivable' | 'payable';
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tafsiliTypes: TafsiliType[];
};

/**
 * سن مطالبات (بدهکاران) / سن بدهی‌ها (بستانکاران) — روی سرفصل و تفصیلی.
 * بازه‌ها: جاری ۰-۳۰ | ۳۱-۶۰ | ۶۱-۹۰ | ۹۱-۱۸۰ | بیش از ۱۸۰ روز.
 */
export function AgingClient({ initialDirection, tenantId, fiscalYears, tafsiliTypes }: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fyId, setFyId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [direction, setDirection] = useState<'receivable' | 'payable'>(initialDirection);
  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [dimensionTypeId, setDimensionTypeId] = useState<string>('11');
  const [asOfDate, setAsOfDate] = useState<string>(todayIsoDate());
  const [includeNonFinal, setIncludeNonFinal] = useState(false);
  const [report, setReport] = useState<AgingReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const apply = () => {
    if (!account || !fyId) { setError('سرفصل و سال مالی را انتخاب کنید'); return; }
    setError(null);
    startTransition(async () => {
      const res = await agingAction(tenantId, fyId, account.id, typeParam(dimensionTypeId), asOfDate, direction, includeNonFinal);
      if (res.status === 'success') setReport(res.data);
      else setError(res.message ?? 'خطا');
    });
  };

  const download = () => {
    if (!account) return;
    void downloadReportXlsx(agingXlsxUrl(fyId, account.id, typeParam(dimensionTypeId), asOfDate, direction), tenantId).catch((e) => setError(e instanceof Error ? e.message : 'دریافت خروجی اکسل ناموفق بود'));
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
      <ReportFilterShell>
        {/* جهت */}
        <ReportFilterField label="نوع گزارش" htmlFor="ag_dir" className="w-40">
          <select
            id="ag_dir"
            value={direction}
            onChange={(e) => setDirection(e.target.value as 'receivable' | 'payable')}
            className={reportSelectClass}
          >
            <option value="receivable">سن مطالبات (بدهکاران)</option>
            <option value="payable">سن بدهی‌ها (بستانکاران)</option>
          </select>
        </ReportFilterField>
        <ReportFilterField label="سال مالی" htmlFor="ag_fy" required className="w-28">
          <select id="ag_fy" value={fyId} onChange={(e) => setFyId(e.target.value)} className={reportSelectClass}>
            {fiscalYears.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </ReportFilterField>
        <ReportFilterField label={direction === 'receivable' ? 'سرفصل بدهکاران' : 'سرفصل بستانکاران'} htmlFor="ag_account" required className="w-52">
          <AccountPicker tenantId={tenantId} value={account} onChange={setAccount} postableOnly={true}
            placeholder={direction === 'receivable' ? 'مثلاً بدهکاران تجاری' : 'مثلاً بستانکاران تجاری'} />
        </ReportFilterField>
        <ReportFilterField label="نوع تفصیلی" htmlFor="ag_dim" required className="w-28">
          <select id="ag_dim" value={dimensionTypeId} onChange={(e) => setDimensionTypeId(e.target.value)} className={reportSelectClass}>
            <option value="">همه‌ی انواع</option>
            {tafsiliTypes.filter((t) => t.id !== 0).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </ReportFilterField>
        <ReportFilterField label="به تاریخ" htmlFor="ag_asof" required className="w-32">
          <JalaliDateInput id="ag_asof" value={asOfDate} onChange={setAsOfDate} />
        </ReportFilterField>
        <ReportFilterField label="وضعیت اسناد">
          <div className="h-8 flex items-center">
            <ReportFilterCheck checked={includeNonFinal} onChange={setIncludeNonFinal}>شامل موقت</ReportFilterCheck>
          </div>
        </ReportFilterField>
        <ReportFilterActions>
          <Button variant="primary" onClick={apply} loading={pending} iconStart={<Search size={13} />}>نمایش گزارش</Button>
          <Button variant="outline" className="rf-icon" title="خروجی اکسل" aria-label="خروجی اکسل" onClick={download} disabled={!report}><FileSpreadsheet size={15} /></Button>
        </ReportFilterActions>
      </ReportFilterShell>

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
