'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, AlertTriangle, ShieldAlert, Loader2 } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import {
  listPurgeDomainsAction,
  listTenantFiscalYearsAction,
  purgeTenantDataAction,
} from '@/features/platform-admin/actions';
import type { PurgeDomain, FiscalYearItem, PurgeResult } from '@/features/platform-admin/types';
import { toFa } from '@/lib/utils';

type Props = { tenantId: string; tenantName: string };
type Tab = 'selective' | 'full';

export function PurgeManager({ tenantId, tenantName }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<Tab>('selective');

  const [domains, setDomains] = useState<PurgeDomain[]>([]);
  const [fiscalYears, setFiscalYears] = useState<FiscalYearItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [fyId, setFyId] = useState<string>(''); // '' = همه‌ی سال‌ها
  const [confirm, setConfirm] = useState('');

  const [result, setResult] = useState<PurgeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [dRes, fyRes] = await Promise.all([
        listPurgeDomainsAction(),
        listTenantFiscalYearsAction(tenantId),
      ]);
      if (dRes.status === 'success') setDomains(dRes.data);
      if (fyRes.status === 'success') setFiscalYears(fyRes.data);
      setLoading(false);
    })();
  }, [tenantId]);

  const toggle = (code: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };
  const allSelected = domains.length > 0 && selected.size === domains.length;
  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(domains.map((d) => d.code)));
  };

  const confirmOk = confirm.trim() === tenantName.trim();

  async function runSelective() {
    if (selected.size === 0) { setError('حداقل یک بخش را انتخاب کنید'); return; }
    if (!confirmOk) { setError('برای تأیید، نام شرکت را دقیقاً وارد کنید'); return; }
    const fyLabel = fyId
      ? fiscalYears.find((f) => f.id === fyId)?.name ?? 'انتخابی'
      : 'همه‌ی دوره های مالی';
    if (!await confirmAction(
      `حذف دائم ${toFa(selected.size)} بخش برای «${fyLabel}» در شرکت «${tenantName}»؟\nاین عمل غیرقابل بازگشت است.`
    )) return;
    setError(null); setResult(null);
    startTransition(async () => {
      const r = await purgeTenantDataAction(tenantId, {
        fiscal_year_id: fyId || undefined,
        domains: Array.from(selected),
        full_reset: false,
        confirm: confirm.trim(),
      });
      if (r.status === 'success') { setResult(r.data); setConfirm(''); router.refresh(); }
      else setError(r.message);
    });
  }

  async function runFullReset() {
    if (!confirmOk) { setError('برای تأیید، نام شرکت را دقیقاً وارد کنید'); return; }
    if (!await confirmAction(
      `بازنشانی کامل شرکت «${tenantName}»؟\nهمه‌ی داده‌های کسب‌وکار (حسابداری، انبار، فروش، خرید، خزانه و…) به‌همراه کدینگ، کالاها، طرف‌حساب‌ها و دوره های مالی برای همیشه حذف می‌شوند. خود شرکت، کاربران و اشتراک باقی می‌مانند.\n\nاین عمل غیرقابل بازگشت است.`
    )) return;
    setError(null); setResult(null);
    startTransition(async () => {
      const r = await purgeTenantDataAction(tenantId, {
        domains: [],
        full_reset: true,
        confirm: confirm.trim(),
      });
      if (r.status === 'success') { setResult(r.data); setConfirm(''); router.refresh(); }
      else setError(r.message);
    });
  }

  return (
    <div className="rounded-xl border border-[var(--brand-danger)] bg-[color-mix(in_oklch,var(--brand-danger)_5%,transparent)] p-5">
      <div className="flex items-center gap-2 mb-1">
        <ShieldAlert size={18} className="text-[var(--brand-danger)]" />
        <h2 className="text-sm font-semibold text-[var(--brand-danger)]">منطقه‌ی خطر — حذف دائم داده‌ها</h2>
      </div>
      <p className="text-sm text-[var(--text-tertiary)] mb-4">
        حذف داده‌های این شرکت به‌صورت غیرقابل بازگشت. برای پاک‌سازی داده‌های تستی/اشتباه یا شروع دوباره.
      </p>

      {/* تب‌ها */}
      <div className="inline-flex rounded-lg border border-[var(--border-primary)] overflow-hidden mb-4">
        <button
          type="button"
          onClick={() => { setTab('selective'); setResult(null); setError(null); }}
          className={`px-4 py-2 text-sm transition ${tab === 'selective'
            ? 'bg-[var(--brand-danger)] text-white font-medium'
            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'}`}
        >
          حذف انتخابی
        </button>
        <button
          type="button"
          onClick={() => { setTab('full'); setResult(null); setError(null); }}
          className={`px-4 py-2 text-sm transition ${tab === 'full'
            ? 'bg-[var(--brand-danger)] text-white font-medium'
            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'}`}
        >
          بازنشانی کامل شرکت
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-[var(--text-tertiary)] py-4">
          <Loader2 size={16} className="animate-spin" /> در حال بارگذاری…
        </div>
      ) : (
        <>
          {error && <Alert variant="danger">{error}</Alert>}

          {tab === 'selective' && (
            <div className="space-y-4">
              {/* انتخاب دوره مالی */}
              <div>
                <label className="block text-sm font-medium mb-1.5">دوره مالی</label>
                <select
                  value={fyId}
                  onChange={(e) => setFyId(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm h-11"
                >
                  <option value="">همه‌ی دوره های مالی (شامل کدینگ و دیتای پایه‌ی بخش‌های انتخابی)</option>
                  {fiscalYears.map((fy) => (
                    <option key={fy.id} value={fy.id}>
                      {fy.name} — {toFa(fy.entry_count)} سند
                    </option>
                  ))}
                </select>
                <p className="text-xs text-[var(--text-tertiary)] mt-1">
                  با انتخاب یک دوره مالی، فقط تراکنش‌های همان دوره حذف می‌شوند و کدینگ/کالا/طرف‌حساب حفظ می‌شود.
                </p>
              </div>

              {/* انتخاب بخش‌ها */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium">بخش‌های داده</label>
                  <button type="button" onClick={toggleAll} className="text-xs text-[var(--color-brand-500)] hover:underline">
                    {allSelected ? 'برداشتن همه' : 'انتخاب همه'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {domains.map((d) => (
                    <label
                      key={d.code}
                      className="flex items-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm cursor-pointer hover:bg-[var(--bg-secondary)]"
                    >
                      <input type="checkbox" checked={selected.has(d.code)} onChange={() => toggle(d.code)} />
                      <span>{d.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <ConfirmField tenantName={tenantName} value={confirm} onChange={setConfirm} />

              <Button variant="danger" onClick={runSelective} disabled={pending || !confirmOk || selected.size === 0}
                iconStart={pending ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}>
                حذف داده‌های انتخابی
              </Button>
            </div>
          )}

          {tab === 'full' && (
            <div className="space-y-4">
              <Alert variant="danger">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  <div className="text-sm">
                    همه‌ی داده‌های کسب‌وکار این شرکت — حسابداری، انبار، فروش، خرید، خزانه، تولید، حقوق‌ودستمزد،
                    دارایی ثابت، POS و مودیان — به‌همراه کدینگ، کالاها، طرف‌حساب‌ها و همه‌ی دوره های مالی برای همیشه حذف می‌شوند.
                    خودِ شرکت، کاربران، نقش‌ها و اشتراک باقی می‌مانند.
                  </div>
                </div>
              </Alert>

              <ConfirmField tenantName={tenantName} value={confirm} onChange={setConfirm} />

              <Button variant="danger" onClick={runFullReset} disabled={pending || !confirmOk}
                iconStart={pending ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}>
                بازنشانی کامل شرکت
              </Button>
            </div>
          )}

          {result && (
            <div className="mt-5 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
              <p className="text-sm font-semibold text-[var(--text-primary)] mb-2">
                {result.full_reset ? 'بازنشانی کامل انجام شد' : 'حذف انجام شد'} — مجموع {toFa(result.total_rows)} ردیف حذف شد
              </p>
              {Object.keys(result.by_table).length > 0 ? (
                <div className="max-h-56 overflow-y-auto rounded border border-[var(--border-primary)]">
                  <table className="w-full text-xs">
                    <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] sticky top-0">
                      <tr><th className="px-3 py-1.5 text-start">جدول</th><th className="px-3 py-1.5 text-start">تعداد</th></tr>
                    </thead>
                    <tbody>
                      {Object.entries(result.by_table).sort((a, b) => b[1] - a[1]).map(([t, n]) => (
                        <tr key={t} className="border-t border-[var(--border-primary)]">
                          <td className="px-3 py-1.5 font-mono">{t}</td>
                          <td className="px-3 py-1.5 tabular-nums">{toFa(n)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-tertiary)]">هیچ داده‌ای برای حذف یافت نشد.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ConfirmField({ tenantName, value, onChange }: {
  tenantName: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">
        برای تأیید، نام شرکت را وارد کنید: <span className="font-mono text-[var(--brand-danger)]">{tenantName}</span>
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={tenantName}
        className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm h-11"
      />
    </div>
  );
}
