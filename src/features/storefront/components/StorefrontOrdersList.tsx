'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, X, ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { OrderStatusBadge } from './OrderStatusBadge';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../helpers';
import { formatNumber as fmtMoney, toFa, toEn } from '@/lib/utils/format';
import type {
  CustomerOrderListItem,
  CustomerOrderStatus,
} from '@/types/api';

type Props = {
  tenantId: string;
  orders: CustomerOrderListItem[];
};

const STATUS_FILTERS: { value: CustomerOrderStatus | 'all'; label: string }[] = [
  { value: 'all',             label: 'همه' },
  { value: 'pending_payment', label: ORDER_STATUS_LABELS.pending_payment.label },
  { value: 'paid',            label: ORDER_STATUS_LABELS.paid.label },
  { value: 'preparing',       label: ORDER_STATUS_LABELS.preparing.label },
  { value: 'shipped',         label: ORDER_STATUS_LABELS.shipped.label },
  { value: 'delivered',       label: ORDER_STATUS_LABELS.delivered.label },
  { value: 'cancelled',       label: ORDER_STATUS_LABELS.cancelled.label },
];

export function StorefrontOrdersList({ tenantId, orders }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const currentStatus = params.get('status') ?? 'all';
  const currentPhone = params.get('phone') ?? '';

  const [phoneInput, setPhoneInput] = useState(currentPhone);

  // ── filter updates ───────────────────────────────────────────
  const setFilter = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    startTransition(() => {
      router.replace(`?${next.toString()}`);
    });
  };

  const setPhone = (phone: string) => {
    setFilter('phone', toEn(phone).replace(/[^0-9]/g, '') || null);
  };

  return (
    <div className="space-y-4">
      {/* ── Filter bar ──────────────────────────────────────── */}
      <Card>
        <CardContent className="p-4 space-y-3">
          {/* Status chips */}
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map(f => {
              const active = currentStatus === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFilter('status', f.value)}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold transition-all duration-100"
                  style={{
                    background: active ? 'var(--color-brand-50)' : 'transparent',
                    color: active
                      ? 'var(--color-brand-700)'
                      : 'var(--text-secondary)',
                    border: '1px solid ' + (active
                      ? 'var(--color-brand-200)'
                      : 'var(--border-primary)'),
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Phone search */}
          <div className="flex gap-2">
            <div className="flex-1 max-w-xs">
              <Input
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setPhone(phoneInput);
                  }
                }}
                placeholder="جستجو با شماره تماس"
                dir="ltr"
                iconStart={<Search size={14} />}
              />
            </div>
            {currentPhone && (
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={() => {
                  setPhoneInput('');
                  setPhone('');
                }}
                iconStart={<X size={14} />}
              >
                پاک کردن
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Table ────────────────────────────────────────────── */}
      <Card>
        {orders.length === 0 ? (
          <CardContent className="py-16 text-center">
            <p className="text-sm text-[var(--text-tertiary)]">
              سفارشی با این معیار یافت نشد
            </p>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr
                  className="text-xs font-semibold text-[var(--text-tertiary)]"
                  style={{ borderBottom: '1px solid var(--border-primary)' }}
                >
                  <Th>شماره</Th>
                  <Th>مشتری</Th>
                  <Th>وضعیت</Th>
                  <Th>روش پرداخت</Th>
                  <Th align="end">مبلغ</Th>
                  <Th>تاریخ</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    className="hover:bg-[var(--bg-secondary)] transition-colors"
                    style={{ borderBottom: '1px solid var(--border-primary)' }}
                  >
                    <Td>
                      <Link
                        href={`/tenants/${tenantId}/storefront/orders/${o.id}`}
                        className="font-mono text-[13px] font-semibold text-[var(--text-primary)] hover:text-[var(--color-brand-700)]"
                        dir="ltr"
                      >
                        {o.order_number}
                      </Link>
                    </Td>
                    <Td>
                      <div className="text-[13px] font-medium text-[var(--text-primary)]">
                        {o.customer_name}
                      </div>
                      <div
                        className="text-[11px] text-[var(--text-tertiary)] tabular mt-0.5"
                        dir="ltr"
                      >
                        {o.customer_phone}
                      </div>
                    </Td>
                    <Td>
                      <OrderStatusBadge status={o.status} />
                    </Td>
                    <Td>
                      <span className="text-[12px] text-[var(--text-secondary)]">
                        {o.payment_method
                          ? PAYMENT_METHOD_LABELS[o.payment_method]
                          : '—'}
                      </span>
                    </Td>
                    <Td align="end">
                      <span className="font-bold text-[13px] tabular">
                        {fmtMoney(o.total_amount)}
                      </span>
                      <span className="text-[10px] text-[var(--text-tertiary)] ms-1">
                        تومان
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[11px] text-[var(--text-tertiary)] tabular">
                        {formatDate(o.placed_at)}
                      </span>
                    </Td>
                    <Td align="end">
                      <Link
                        href={`/tenants/${tenantId}/storefront/orders/${o.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-brand-700)] hover:underline"
                      >
                        مشاهده
                        <ArrowLeft size={11} />
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {orders.length >= 50 && (
        <p className="text-xs text-[var(--text-tertiary)] text-center">
          فقط ۵۰ مورد اول نمایش داده می‌شود. برای جستجوی دقیق‌تر از فیلترها استفاده کنید.
        </p>
      )}
    </div>
  );
}

// ─── small helpers ────────────────────────────────────────────────

function Th({
  children, align = 'start',
}: {
  children?: React.ReactNode;
  align?: 'start' | 'end';
}) {
  return (
    <th
      className="px-3 py-3 font-semibold"
      style={{ textAlign: align === 'end' ? 'left' : 'right' }}
    >
      {children}
    </th>
  );
}

function Td({
  children, align = 'start',
}: {
  children?: React.ReactNode;
  align?: 'start' | 'end';
}) {
  return (
    <td
      className="px-3 py-3 align-middle"
      style={{ textAlign: align === 'end' ? 'left' : 'right' }}
    >
      {children}
    </td>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return toFa(`${y}/${m}/${day} ${h}:${min}`);
}
