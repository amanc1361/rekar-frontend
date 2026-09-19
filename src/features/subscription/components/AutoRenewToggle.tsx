'use client';

import { useState, useTransition } from 'react';
import { Check, Loader2, RefreshCw } from 'lucide-react';
import { setAutoRenewAction } from '@/features/subscription/actions';

/**
 * AutoRenewToggle — روشن/خاموش‌کردن تمدید خودکار.
 *
 * توضیح صریح می‌دهد که تمدید خودکار مبلغی برداشت نمی‌کند — فقط مهلت
 * تمدید می‌شود و صورتحساب صادر می‌گردد. اگر این را نگوییم، کاربر
 * انتظار برداشت از کارت دارد و بعداً گلایه می‌کند.
 */
export function AutoRenewToggle({ tenantId, initial }: { tenantId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  const toggle = () =>
    start(async () => {
      const next = !on;
      const r = await setAutoRenewAction(tenantId, next);
      if (r.status === 'success') {
        setOn(next);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    });

  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-[var(--border-primary)] p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <RefreshCw size={15} className="text-[var(--text-tertiary)]" />
          <span className="font-medium text-[var(--text-primary)]">تمدید خودکار</span>
          {saved && (
            <span className="inline-flex items-center gap-0.5 text-[11px] text-[var(--success)]">
              <Check size={11} /> ذخیره شد
            </span>
          )}
        </div>
        <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
          با روشن بودن، اشتراک شما پیش از انقضا تمدید می‌شود تا سرویس قطع نشود.
          مبلغی از کارت برداشت نمی‌شود — صورتحساب صادر می‌گردد و همکاران ما تماس می‌گیرند.
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={toggle}
        disabled={pending}
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50"
        style={{ background: on ? 'var(--color-brand-600)' : 'var(--bg-secondary)' }}
      >
        <span
          className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all"
          style={{ insetInlineStart: on ? '1.5rem' : '0.125rem' }}
        >
          {pending && <Loader2 size={12} className="m-1 animate-spin text-[var(--text-tertiary)]" />}
        </span>
      </button>
    </div>
  );
}
