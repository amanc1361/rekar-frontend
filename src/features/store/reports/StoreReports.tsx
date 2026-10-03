'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { Alert } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatNumber } from '@/lib/utils/format';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { storeReportAction, type ReportKind, type ReportName, type ReportRow } from './actions';
import { currentMonth } from './period';

const REPORTS: { key: ReportName; label: string }[] = [{ key: 'by-item', label: 'به تفکیک کالا/خدمت' }, { key: 'by-party', label: 'به تفکیک طرف حساب' }, { key: 'by-day', label: 'روزانه' }];

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-1 rounded-lg bg-[var(--bg-secondary)] p-1">
      {options.map((o) => (
        <label key={o.key} className={`flex h-8 cursor-pointer items-center rounded-md px-3 text-sm ${value === o.key ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
          <input type="radio" className="sr-only" checked={value === o.key} onChange={() => onChange(o.key)} />{o.label}
        </label>
      ))}
    </div>
  );
}

/** گزارش‌های فروشگاه: فروش/خرید به تفکیک کالا/خدمت، طرف حساب یا روز — پس از کسر برگشت‌ها */
export function StoreReports({ tenantId, kinds }: { tenantId: string; kinds: ReportKind[] }) {
  const m = currentMonth();
  const [kind, setKind] = useState<ReportKind>(kinds[0] ?? 'sale');
  const [report, setReport] = useState<ReportName>('by-item');
  const [from, setFrom] = useState(m.monthStart);
  const [to, setTo] = useState(m.today);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const load = useCallback(() => start(async () => {
    const r = await storeReportAction(tenantId, report, kind, from, to);
    if (r.status === 'error') { setError(r.message); setRows([]); return; }
    setError(null);
    setRows(r.data);
  }), [tenantId, report, kind, from, to]);
  useEffect(() => { if (from && to) load(); }, [load, from, to]);

  const sum = (f: 'net' | 'vat' | 'total') => rows.reduce((a, r) => a + Number(r[f]), 0);
  const th = 'border-b border-[var(--border-primary)] px-3 py-2 text-start font-medium';
  const td = 'border-b border-[var(--border-primary)] px-3 py-1.5';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Seg label="نوع" value={kind} onChange={setKind} options={kinds.map((k) => ({ key: k, label: k === 'sale' ? 'فروش' : 'خرید' }))} />
        <Seg label="گزارش" value={report} onChange={setReport} options={REPORTS} />
        <div className="w-40"><JalaliDateInput id="rp_from" value={from} onChange={setFrom} /></div>
        <span className="pb-2 text-sm text-[var(--text-tertiary)]">تا</span>
        <div className="w-40"><JalaliDateInput id="rp_to" value={to} onChange={setTo} min={from} /></div>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            <tr>
              <th className={th}>{report === 'by-day' ? 'تاریخ' : report === 'by-party' ? 'طرف حساب' : 'کالا / خدمت'}</th>
              {report === 'by-item' ? <th className={th}>مقدار</th> : <th className={th}>فاکتور / برگشت</th>}
              <th className={th}>خالص</th><th className={th}>مالیات</th><th className={th}>جمع</th>
            </tr>
          </thead>
          <tbody className={pending ? 'opacity-50' : ''}>
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="px-3 py-8 text-center text-[var(--text-tertiary)]">{pending ? 'در حال بارگذاری…' : 'در این بازه موردی نیست'}</td></tr>
            ) : rows.map((r) => (
              <tr key={r.key}>
                <td className={td}>{report === 'by-day' ? formatIsoJalali(r.key) : <>{r.name} {r.code && <span className="text-xs text-[var(--text-tertiary)]" dir="ltr">({r.code})</span>}</>}</td>
                <td className={`${td} tabular-nums`}>{report === 'by-item' ? `${Number(r.quantity).toLocaleString('fa-IR')} ${r.unit ?? ''}` : `${r.count.toLocaleString('fa-IR')}${r.return_count ? ` / ${r.return_count.toLocaleString('fa-IR')}` : ''}`}</td>
                <td className={`${td} tabular-nums`}>{formatNumber(r.net)}</td>
                <td className={`${td} tabular-nums`}>{formatNumber(r.vat)}</td>
                <td className={`${td} tabular-nums font-medium`}>{formatNumber(r.total)}</td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot className="bg-[var(--bg-secondary)] font-semibold">
              <tr><td className="px-3 py-2" colSpan={2}>جمع</td><td className="px-3 py-2 tabular-nums">{formatNumber(sum('net'))}</td>
                <td className="px-3 py-2 tabular-nums">{formatNumber(sum('vat'))}</td><td className="px-3 py-2 tabular-nums">{formatNumber(sum('total'))}</td></tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="text-xs text-[var(--text-tertiary)]">مبالغ پس از کسر برگشت‌ها؛ «خالص» = مبلغ قبل از مالیات (پس از تخفیف و اضافات/کسورات).</p>
    </div>
  );
}
