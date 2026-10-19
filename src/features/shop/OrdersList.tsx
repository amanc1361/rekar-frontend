'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { shopOrdersAction, type ShopOrder } from './actions';
import { PAYMENT_LABEL, STATUS_LABEL, STATUS_VARIANT } from './labels';

const fa = (v: string | number) => Math.round(Number(v || 0)).toLocaleString('fa-IR');
const TABS: [string, string][] = [['', 'همه'], ['pending_payment', 'در انتظار پرداخت'], ['paid', 'پرداخت‌شده'], ['processing', 'در حال آماده‌سازی'],
  ['shipped', 'ارسال‌شده'], ['delivered', 'تحویل‌شده'], ['cancelled', 'لغوشده'], ['expired', 'منقضی']];

export function OrdersList({ tenantId }: { tenantId: string }) {
  const [tab, setTab] = useState('');
  const [rows, setRows] = useState<ShopOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setRows(null);
    shopOrdersAction(tenantId, tab).then((r) => (r.status === 'success' ? setRows(r.data) : setError(r.message)));
  }, [tenantId, tab]);
  return (
    <div className="space-y-3">
      <div role="tablist" className="flex flex-wrap gap-1">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`h-8 rounded-md px-3 text-sm ${tab === k ? 'bg-[var(--color-brand-500,#3b82f6)] font-semibold text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'}`}>{l}</button>
        ))}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <Card><CardContent className="p-0">
        {rows === null ? <p className="p-6 text-sm text-[var(--text-tertiary)]">در حال بارگذاری…</p> : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-[var(--text-tertiary)]">سفارشی نیست</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]"><tr>
              <th className="p-3 text-start">شماره</th><th className="p-3 text-start">تاریخ</th><th className="p-3 text-start">مشتری</th>
              <th className="p-3 text-start">شهر</th><th className="p-3 text-start">پرداخت</th><th className="p-3 text-end">مبلغ</th><th className="p-3 text-start">وضعیت</th>
            </tr></thead>
            <tbody>{rows.map((o) => (
              <tr key={o.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                <td className="p-3"><Link className="font-semibold hover:underline" href={`/tenants/${tenantId}/storefront/orders/${o.id}`}>{fa(o.order_number)}</Link></td>
                <td className="p-3">{new Date(o.created_at).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                <td className="p-3">{o.customer_name}<div className="text-xs text-[var(--text-tertiary)]" dir="ltr">{o.mobile}</div></td>
                <td className="p-3">{o.city}</td>
                <td className="p-3">{PAYMENT_LABEL[o.payment_method]}</td>
                <td className="p-3 text-end tabular-nums">{fa(o.total)}</td>
                <td className="p-3"><Badge size="sm" variant={STATUS_VARIANT[o.status]}>{STATUS_LABEL[o.status]}</Badge></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </CardContent></Card>
    </div>
  );
}
