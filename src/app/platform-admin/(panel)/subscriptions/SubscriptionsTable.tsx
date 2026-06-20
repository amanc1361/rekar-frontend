'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui';
import { listAdminSubscriptionsAction } from '@/features/platform-admin/actions';
import { formatDate, toFa } from '@/lib/utils';
import type { AdminSubscriptionItem } from '@/features/platform-admin/types';

const STATUS_LABELS: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  active: { label: 'فعال', variant: 'success' },
  trial: { label: 'آزمایشی', variant: 'warning' },
  expired: { label: 'منقضی', variant: 'danger' },
  cancelled: { label: 'لغو شده', variant: 'default' },
};

const FILTERS = [
  { value: '', label: 'همه' },
  { value: 'active', label: 'فعال' },
  { value: 'trial', label: 'آزمایشی' },
  { value: 'expired', label: 'منقضی' },
  { value: 'cancelled', label: 'لغو شده' },
];

function money(irr: number) {
  return toFa(Math.round(irr / 10).toLocaleString('en-US'));
}

export function SubscriptionsTable({
  initialItems, initialTotal,
}: { initialItems: AdminSubscriptionItem[]; initialTotal: number }) {
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [status, setStatus] = useState('');
  const [pending, startTransition] = useTransition();

  function onFilter(s: string) {
    setStatus(s);
    startTransition(async () => {
      const r = await listAdminSubscriptionsAction(s, 1);
      if (r.status === 'success') {
        setItems(r.data.data ?? []);
        setTotal(r.data.total);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => onFilter(f.value)}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
              status === f.value
                ? 'bg-[var(--brand-primary)] text-white'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
            <tr>
              <th className="text-right font-medium px-4 py-3">شرکت</th>
              <th className="text-right font-medium px-4 py-3">پلن</th>
              <th className="text-right font-medium px-4 py-3">مبلغ (تومان)</th>
              <th className="text-center font-medium px-4 py-3">وضعیت</th>
              <th className="text-right font-medium px-4 py-3">انقضا</th>
              <th className="text-right font-medium px-4 py-3">تاریخ</th>
              <th className="text-center font-medium px-4 py-3">دسترسی‌ها</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-10 text-[var(--text-tertiary)]">
                  {pending ? 'در حال بارگذاری...' : 'اشتراکی یافت نشد'}
                </td>
              </tr>
            ) : (
              items.map((it) => {
                const st = STATUS_LABELS[it.status] ?? { label: it.status, variant: 'default' as const };
                return (
                  <tr key={it.id} className="border-t border-[var(--border-secondary)]">
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{it.tenant_name}</td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{it.plan_name}</td>
                    <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                      {it.amount > 0 ? money(it.amount) : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={st.variant} size="sm">{st.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-tertiary)]">
                      {it.expires_at ? formatDate(it.expires_at) : '—'}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(it.created_at)}</td>
                    <td className="px-4 py-3 text-center">
                      <Link
                        href={`/platform-admin/subscriptions/${it.tenant_id}/access`}
                        className="text-xs text-[var(--color-brand-500,#6366f1)] hover:underline"
                      >
                        مدیریت دسترسی
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[var(--text-tertiary)]">مجموع: {toFa(total)} اشتراک</p>
    </div>
  );
}
