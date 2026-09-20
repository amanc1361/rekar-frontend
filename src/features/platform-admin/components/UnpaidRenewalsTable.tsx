'use client';

import { useState, useTransition } from 'react';
import { Check, Loader2, Phone } from 'lucide-react';
import { markRenewalPaidAction } from '@/features/platform-admin/actions';
import type { UnpaidRenewalItem } from '@/features/platform-admin/api';

const fa = (v: string | number) => Number(v || 0).toLocaleString('fa-IR');
/** ریال ذخیره‌شده → تومان برای نمایش */
const toman = (rial: string | number) => Math.floor(Number(rial || 0) / 10).toLocaleString('fa-IR');

export function UnpaidRenewalsTable({ items, total }: { items: UnpaidRenewalItem[]; total: string }) {
  const [done, setDone] = useState<Set<string>>(new Set());

  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-[var(--border-primary)] py-12 text-center text-sm text-[var(--text-tertiary)]">
        همه‌ی تمدیدها وصول شده‌اند
      </p>
    );
  }

  const remaining = items.filter((i) => !done.has(i.subscription_id));

  return (
    <>
      <div className="flex items-center justify-between rounded-lg bg-[var(--warning)]/10 px-4 py-2.5 text-sm">
        <span className="text-[var(--warning)]">
          {fa(remaining.length)} مورد در انتظار وصول
        </span>
        <span className="font-semibold tabular-nums text-[var(--warning)]">
          {toman(total)} تومان
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr>
              <th className="px-3 py-2.5 text-start font-medium">شرکت</th>
              <th className="px-3 py-2.5 text-start font-medium">ماژول</th>
              <th className="px-3 py-2.5 text-start font-medium">تا تاریخ</th>
              <th className="px-3 py-2.5 text-end font-medium">مبلغ</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <Row
                key={it.subscription_id}
                item={it}
                done={done.has(it.subscription_id)}
                onDone={() => setDone((s) => new Set(s).add(it.subscription_id))}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Row({
  item, done, onDone,
}: { item: UnpaidRenewalItem; done: boolean; onDone: () => void }) {
  const [pending, start] = useTransition();

  const mark = () =>
    start(async () => {
      const r = await markRenewalPaidAction(item.subscription_id);
      if (r.status === 'success') onDone();
    });

  return (
    <tr className={`border-t border-[var(--border-primary)] ${done ? 'opacity-40' : ''}`}>
      <td className="px-3 py-2.5">
        <div className="font-medium text-[var(--text-primary)]">{item.tenant_name || '—'}</div>
        {item.tenant_phone && (
          <a
            href={`tel:${item.tenant_phone}`}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--text-tertiary)]"
            dir="ltr"
          >
            <Phone size={10} />
            {item.tenant_phone}
          </a>
        )}
      </td>
      <td className="px-3 py-2.5 text-[var(--text-secondary)]">{item.module_name}</td>
      <td className="px-3 py-2.5 tabular-nums text-[var(--text-secondary)]" dir="ltr">
        {item.expires_at}
      </td>
      <td className="px-3 py-2.5 text-end tabular-nums">{toman(item.amount)}</td>
      <td className="px-3 py-2.5">
        {done ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--success)]">
            <Check size={12} /> وصول شد
          </span>
        ) : (
          <button
            type="button"
            onClick={mark}
            disabled={pending}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-primary)] px-2.5 py-1 text-xs"
          >
            {pending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
            ثبت وصول
          </button>
        )}
      </td>
    </tr>
  );
}
