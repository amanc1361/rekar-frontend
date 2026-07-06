'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Play, Lock, Unlock, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import {
  batchCalculatePeriodAction, finalizePeriodAction, reopenPeriodAction,
  deletePeriodAction,
} from '@/features/payroll/actions';
import { toFa } from '@/lib/utils';
import type { PayrollPeriod } from '@/features/payroll/types';

type Props = {
  tenantId: string;
  period: PayrollPeriod;
};

export function PeriodActions({ tenantId, period }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [batchResult, setBatchResult] = useState<{ created: number; skipped: number; errors: string[] } | null>(null);
  const [showResult, setShowResult] = useState(false);

  async function onCalculate() {
    const msg = period.slip_count > 0
      ? `محاسبه دسته‌جمعی فیش‌های پیش‌نویس فعلی را پاک کرده و فیش‌های جدید می‌سازد. ادامه می‌دهید؟`
      : 'برای همه پرسنل فعال با حکم فعال، فیش حقوقی محاسبه می‌شود. ادامه می‌دهید؟';
    if (!await confirmAction(msg)) return;

    startTransition(async () => {
      const r = await batchCalculatePeriodAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      setBatchResult({ created: r.data.created, skipped: r.data.skipped, errors: r.data.errors });
      setShowResult(true);
      router.refresh();
    });
  }

  async function onFinalize() {
    if (!await confirmAction(`دوره ${period.period_no} دائم شود؟ پس از دائم‌سازی، ویرایش فیش‌ها ممکن نیست.`)) return;
    startTransition(async () => {
      const r = await finalizePeriodAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onReopen() {
    if (!await confirmAction('این دوره از حالت دائم خارج می‌شود تا ویرایش ممکن باشد. ادامه می‌دهید؟')) return;
    startTransition(async () => {
      const r = await reopenPeriodAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction(`دوره ${period.period_no} و همه فیش‌های آن حذف شود؟`)) return;
    startTransition(async () => {
      const r = await deletePeriodAction(tenantId, period.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/payroll/periods`);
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
            دائم‌سازی
          </Button>
        )}
        {period.status === 'finalized' && (
          <Button variant="outline" onClick={onReopen} loading={pending} iconStart={<Unlock size={13} />}>
            بازگشایی دوره
          </Button>
        )}
        {period.status !== 'finalized' && (
          <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
            حذف
          </Button>
        )}
      </div>

      {showResult && batchResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowResult(false)}>
          <div className="bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-primary)] p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
              <CheckCircle size={18} className="text-[var(--brand-success)]" />
              نتیجه محاسبه دسته‌جمعی
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-baseline border-b border-[var(--border-secondary)] pb-2">
                <span>تعداد فیش ساخته‌شده</span>
                <span className="font-bold tabular-nums text-[var(--brand-success)]">{toFa(batchResult.created)}</span>
              </div>
              <div className="flex justify-between items-baseline border-b border-[var(--border-secondary)] pb-2">
                <span>تعداد رد شده (دارای فیش یا فاقد حکم)</span>
                <span className="font-bold tabular-nums">{toFa(batchResult.skipped)}</span>
              </div>
              {batchResult.errors.length > 0 && (
                <div className="mt-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-tertiary)] mb-2">
                    <AlertCircle size={12} /> پیام‌ها / خطاها
                  </div>
                  <ul className="text-xs space-y-1 max-h-40 overflow-auto bg-[var(--bg-secondary)] rounded p-2">
                    {batchResult.errors.map((e, i) => (
                      <li key={i} className="border-b border-[var(--border-secondary)] last:border-0 py-1">{e}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={() => setShowResult(false)}>بستن</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
