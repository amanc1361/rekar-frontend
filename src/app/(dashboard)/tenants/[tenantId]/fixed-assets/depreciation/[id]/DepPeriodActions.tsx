'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Play, Lock, Unlock, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui';
import {
  batchCalculateAction, finalizeDepPeriodAction, reopenDepPeriodAction,
  deleteDepPeriodAction,
} from '@/features/fixedassets/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { DepreciationPeriod } from '@/features/fixedassets/types';

type Props = {
  tenantId: string;
  period: DepreciationPeriod;
};

export function DepPeriodActions({ tenantId, period }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ calculated: number; skipped: number; total_dep: string; errors: string[] } | null>(null);

  async function onCalculate() {
    const msg = period.line_count > 0
      ? 'محاسبه مجدد فعلی پاک شده و دوباره انجام می‌شود. ادامه می‌دهید؟'
      : 'برای همه دارایی‌های فعال، استهلاک ماهانه محاسبه می‌شود. ادامه؟';
    if (!await confirmAction(msg)) return;
    startTransition(async () => {
      const r = await batchCalculateAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      setResult(r.data);
      router.refresh();
    });
  }

  async function onFinalize() {
    if (!await confirmAction(`دوره ${period.period_no} دائم و سند حسابداری صادر شود؟`)) return;
    startTransition(async () => {
      const r = await finalizeDepPeriodAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onReopen() {
    if (!await confirmAction('این دوره از دائم خارج می‌شود و سند معکوس‌سازی می‌شود. ادامه؟')) return;
    startTransition(async () => {
      const r = await reopenDepPeriodAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction(`دوره ${period.period_no} حذف شود؟`)) return;
    startTransition(async () => {
      const r = await deleteDepPeriodAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/fixed-assets/depreciation`);
    });
  }

  return (
    <>
      <div className="flex gap-2 flex-wrap">
        {period.status !== 'finalized' && (
          <Button onClick={onCalculate} loading={pending} iconStart={<Play size={13} />}>
            محاسبه دسته‌جمعی
          </Button>
        )}
        {period.status === 'calculated' && (
          <Button variant="outline" onClick={onFinalize} loading={pending} iconStart={<Lock size={13} />}>
            دائم‌سازی و صدور سند
          </Button>
        )}
        {period.status === 'finalized' && (
          <Button variant="outline" onClick={onReopen} loading={pending} iconStart={<Unlock size={13} />}>
            بازگشایی
          </Button>
        )}
        {period.status !== 'finalized' && (
          <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
            حذف
          </Button>
        )}
      </div>

      {result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setResult(null)}>
          <div className="bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-primary)] p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
              <CheckCircle size={18} className="text-[var(--brand-success)]" />
              نتیجه محاسبه استهلاک
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-baseline border-b border-[var(--border-secondary)] pb-2">
                <span>تعداد دارایی استهلاک‌شده</span>
                <span className="font-bold tabular-nums text-[var(--brand-success)]">{toFa(result.calculated)}</span>
              </div>
              <div className="flex justify-between items-baseline border-b border-[var(--border-secondary)] pb-2">
                <span>تعداد رد شده</span>
                <span className="font-bold tabular-nums">{toFa(result.skipped)}</span>
              </div>
              <div className="flex justify-between items-baseline border-b border-[var(--border-secondary)] pb-2">
                <span>جمع استهلاک</span>
                <span className="font-bold tabular-nums text-[var(--brand-primary)]">{formatNumber(result.total_dep)} ریال</span>
              </div>
              {result.errors.length > 0 && (
                <div className="mt-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-tertiary)] mb-2">
                    <AlertCircle size={12} /> خطاها
                  </div>
                  <ul className="text-xs space-y-1 max-h-40 overflow-auto bg-[var(--bg-secondary)] rounded p-2">
                    {result.errors.map((e, i) => (
                      <li key={i} className="border-b border-[var(--border-secondary)] last:border-0 py-1">{e}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={() => setResult(null)}>بستن</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
