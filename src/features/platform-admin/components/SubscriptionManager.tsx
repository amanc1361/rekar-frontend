'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, Check, XCircle } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { manualSubscriptionAction, cancelSubscriptionAction } from '@/features/platform-admin/actions';
import type { PlanItem } from '@/features/platform-admin/types';
import { toFa } from '@/lib/utils';

type Props = {
  tenantId: string;
  plans: PlanItem[];
  currentStatus: string;
};

const DURATION_PRESETS = [
  { label: '۱ ماه', days: 30 },
  { label: '۳ ماه', days: 90 },
  { label: '۶ ماه', days: 180 },
  { label: '۱ سال', days: 365 },
];

export function SubscriptionManager({ tenantId, plans, currentStatus }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [planId, setPlanId] = useState(plans[0]?.id ?? '');
  const [duration, setDuration] = useState(365);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function activate() {
    if (!planId) {
      setMsg({ type: 'error', text: 'یک پلن انتخاب کنید' });
      return;
    }
    const plan = plans.find((p) => p.id === planId);
    if (!await confirmAction(`اشتراک پلن «${plan?.name}» برای ${toFa(duration)} روز فعال/تمدید شود؟`)) return;
    setMsg(null);
    startTransition(async () => {
      const r = await manualSubscriptionAction(tenantId, planId, duration);
      if (r.status === 'success') {
        setMsg({ type: 'success', text: 'اشتراک با موفقیت فعال/تمدید شد' });
        router.refresh();
      } else {
        setMsg({ type: 'error', text: r.message });
      }
    });
  }

  function cancel() {
    const reason = prompt('دلیل لغو اشتراک:');
    if (reason === null) return;
    setMsg(null);
    startTransition(async () => {
      const r = await cancelSubscriptionAction(tenantId, reason || 'لغو توسط مدیر');
      if (r.status === 'success') {
        setMsg({ type: 'success', text: 'اشتراک لغو شد' });
        router.refresh();
      } else {
        setMsg({ type: 'error', text: r.message });
      }
    });
  }

  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div className="flex items-center gap-2 mb-4">
        <CreditCard size={18} className="text-[var(--color-brand-500)]" />
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">مدیریت دستی اشتراک</h2>
      </div>
      <p className="text-sm text-[var(--text-tertiary)] mb-4">
        برای زمانی که مشتری به‌صورت تلفنی یا حضوری پرداخت کرده — فعال‌سازی، تمدید یا تغییر پلن.
        اگر اشتراک فعال باشد، مدت جدید از تاریخ انقضای فعلی اضافه می‌شود.
      </p>

      {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
        <div>
          <label className="block text-sm font-medium mb-1.5">پلن</label>
          <select
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm h-11"
          >
            {plans.length === 0 && <option value="">پلنی تعریف نشده</option>}
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {toFa(Math.round(p.final_price / 10).toLocaleString('en-US'))} تومان
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">مدت</label>
          <div className="flex gap-1.5">
            {DURATION_PRESETS.map((d) => (
              <button
                key={d.days}
                type="button"
                onClick={() => setDuration(d.days)}
                className={
                  duration === d.days
                    ? 'flex-1 rounded-md px-2 py-2 text-sm bg-[var(--color-brand-500)] text-white'
                    : 'flex-1 rounded-md px-2 py-2 text-sm border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                }
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-5">
        <Button onClick={activate} disabled={pending || !planId} iconStart={<Check size={16} />}>
          فعال‌سازی / تمدید
        </Button>
        {currentStatus !== 'cancelled' && (
          <Button onClick={cancel} variant="ghost" disabled={pending} iconStart={<XCircle size={16} />}>
            لغو اشتراک
          </Button>
        )}
      </div>
    </div>
  );
}
