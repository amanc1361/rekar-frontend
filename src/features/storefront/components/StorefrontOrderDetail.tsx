'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight, Package, Truck, Home, RefreshCw, XCircle,
  Phone, Mail, MapPin, User, CreditCard, FileText, Clock,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { OrderStatusBadge } from './OrderStatusBadge';
import { CancelOrderDialog } from './CancelOrderDialog';
import {
  ALLOWED_TRANSITIONS,
  TRANSITION_VERB,
  PAYMENT_METHOD_LABELS,
  STATUS_TIMELINE,
  ORDER_STATUS_LABELS,
} from '../helpers';
import { updateOrderStatusAction } from '../actions';
import { formatNumber as fmtMoney, toFa, formatDateTime } from '@/lib/utils/format';
import type {
  CustomerOrderDetail,
  CustomerOrderStatus,
} from '@/types/api';

type Props = {
  tenantId: string;
  initial: CustomerOrderDetail;
};

const STATUS_ICONS: Record<CustomerOrderStatus, React.ComponentType<{ size?: number }>> = {
  pending_payment: Clock,
  paid:            CheckCircle2,
  preparing:       Package,
  shipped:         Truck,
  delivered:       Home,
  cancelled:       XCircle,
  refunded:        RefreshCw,
};

export function StorefrontOrderDetail({ tenantId, initial }: Props) {
  const router = useRouter();
  const [order, setOrder] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const allowedNext = ALLOWED_TRANSITIONS[order.status];

  // ── status transition handler ─────────────────────────────────
  const transitionTo = (status: CustomerOrderStatus, reason?: string) => {
    setErrorMsg(null);
    // هنگام ارسال، کد رهگیری پستی را از مالک می‌گیریم (اختیاری)
    let tracking: { code?: string; carrier?: string } | undefined;
    if (status === 'shipped') {
      const code = window.prompt('کد رهگیری پستی را وارد کنید (اختیاری):', order.tracking_code || '');
      if (code === null) return; // انصراف
      let carrier = '';
      if (code.trim()) {
        carrier = window.prompt('نام شرکت حمل (مثلاً پست پیشتاز):', order.tracking_carrier || '') || '';
      }
      tracking = { code: code.trim(), carrier: carrier.trim() };
    }
    startTransition(async () => {
      const result = await updateOrderStatusAction(tenantId, order.id, status, reason, tracking);
      if (result.status === 'success') {
        router.refresh();
        setOrder({
          ...order,
          status,
          ...(tracking ? { tracking_code: tracking.code, tracking_carrier: tracking.carrier } : {}),
        });
        setCancelOpen(false);
      } else {
        setErrorMsg(result.message);
        setCancelOpen(false);
      }
    });
  };

  const handleCancel = (reason: string) => {
    transitionTo('cancelled', reason || undefined);
  };

  return (
    <div className="space-y-4">
      {/* ── Back link + status header ──────────────────────── */}
      <div>
        <Link
          href={`/tenants/${tenantId}/storefront/orders`}
          className="inline-flex items-center gap-1 text-xs text-[var(--text-tertiary)] hover:text-[var(--color-brand-700)] mb-3 transition-colors"
        >
          <ArrowRight size={12} />
          بازگشت به فهرست سفارش‌ها
        </Link>

        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-3 mb-1.5 flex-wrap">
              <h1 className="text-xl font-bold text-[var(--text-primary)] font-mono" dir="ltr">
                {order.order_number}
              </h1>
              <OrderStatusBadge status={order.status} size="md" />
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">
              ثبت شده در {formatDateTime(order.placed_at)}
            </p>
          </div>

          {/* ── Status transitions ──────────────────────── */}
          {allowedNext.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {allowedNext.map((nextStatus) => {
                if (nextStatus === 'cancelled') {
                  return (
                    <Button
                      key={nextStatus}
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setCancelOpen(true)}
                      disabled={isPending}
                      iconStart={<XCircle size={14} />}
                      className="text-[var(--danger)]"
                    >
                      لغو سفارش
                    </Button>
                  );
                }
                return (
                  <Button
                    key={nextStatus}
                    type="button"
                    variant={isPrimaryTransition(order.status, nextStatus) ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => transitionTo(nextStatus)}
                    loading={isPending}
                    disabled={isPending}
                  >
                    {TRANSITION_VERB[nextStatus]}
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {errorMsg && <Alert variant="danger">{errorMsg}</Alert>}

      {/* ── Status timeline ─────────────────────────────────── */}
      {order.status !== 'cancelled' && order.status !== 'refunded' && (
        <StatusTimeline order={order} />
      )}

      {order.status === 'cancelled' && order.cancelled_reason && (
        <Alert variant="danger">
          <div className="font-semibold mb-1">دلیل لغو:</div>
          <div>{order.cancelled_reason}</div>
        </Alert>
      )}

      {/* ── Customer + shipping info ───────────────────────── */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <h3 className="font-bold text-[var(--text-primary)] flex items-center gap-2">
              <User size={16} />
              مشخصات گیرنده
            </h3>
          </CardHeader>
          <CardContent className="space-y-2.5 p-5">
            <Row label="نام">{order.customer_name}</Row>
            <Row label="تلفن">
              <a
                href={`tel:${order.customer_phone}`}
                className="inline-flex items-center gap-1.5 text-[var(--color-brand-700)] hover:underline tabular"
                dir="ltr"
              >
                <Phone size={12} />
                {order.customer_phone}
              </a>
            </Row>
            {order.customer_email && (
              <Row label="ایمیل">
                <a
                  href={`mailto:${order.customer_email}`}
                  className="inline-flex items-center gap-1.5 text-[var(--color-brand-700)] hover:underline"
                  dir="ltr"
                >
                  <Mail size={12} />
                  {order.customer_email}
                </a>
              </Row>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="font-bold text-[var(--text-primary)] flex items-center gap-2">
              <MapPin size={16} />
              آدرس تحویل
            </h3>
          </CardHeader>
          <CardContent className="space-y-2.5 p-5">
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {order.shipping_address}
            </p>
            {(order.shipping_city || order.shipping_province) && (
              <p className="text-xs text-[var(--text-tertiary)]">
                {[order.shipping_city, order.shipping_province]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {order.shipping_postal_code && (
              <p className="text-xs text-[var(--text-tertiary)] tabular" dir="ltr">
                کد پستی: {order.shipping_postal_code}
              </p>
            )}
            {(order.shipping_method_name || order.tracking_code) && (
              <div
                className="mt-3 pt-3 space-y-1.5"
                style={{ borderTop: '1px dashed var(--border-primary)' }}
              >
                {order.shipping_method_name && (
                  <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Truck size={13} />
                    روش ارسال: {order.shipping_method_name}
                  </p>
                )}
                {order.tracking_code && (
                  <p className="text-xs text-[var(--text-secondary)] tabular" dir="ltr">
                    <span dir="rtl">کد رهگیری{order.tracking_carrier ? ` (${order.tracking_carrier})` : ''}: </span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{order.tracking_code}</span>
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Items ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Package size={16} />
            اقلام سفارش ({toFa(order.lines.length)})
          </h3>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px]">
            <thead>
              <tr
                className="text-xs font-semibold text-[var(--text-tertiary)]"
                style={{ borderBottom: '1px solid var(--border-primary)' }}
              >
                <th className="px-4 py-3 text-start">محصول</th>
                <th className="px-4 py-3 text-end">تعداد</th>
                <th className="px-4 py-3 text-end">قیمت واحد</th>
                <th className="px-4 py-3 text-end">جمع خط</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((line, i) => (
                <tr
                  key={line.line_no}
                  style={{
                    borderTop: i > 0 ? '1px solid var(--border-primary)' : undefined,
                  }}
                >
                  <td className="px-4 py-3">
                    <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                      {line.product_name}
                    </div>
                    {line.product_code && (
                      <div className="text-[11px] text-[var(--text-tertiary)] tabular mt-0.5" dir="ltr">
                        #{line.product_code}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <span className="text-[13px] font-semibold tabular">
                      {toFa(parseFloat(line.quantity))}
                    </span>
                    {line.unit_label && (
                      <span className="text-[10px] text-[var(--text-tertiary)] ms-1">
                        {line.unit_label}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <span className="text-[12px] tabular text-[var(--text-secondary)]">
                      {fmtMoney(line.unit_price)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <span className="text-[13px] font-bold tabular">
                      {fmtMoney(line.line_total)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Totals + Payment ───────────────────────────────── */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <h3 className="font-bold text-[var(--text-primary)] flex items-center gap-2">
              <CreditCard size={16} />
              پرداخت
            </h3>
          </CardHeader>
          <CardContent className="space-y-2.5 p-5">
            <Row label="روش پرداخت">
              {order.payment_method ? PAYMENT_METHOD_LABELS[order.payment_method] : '—'}
            </Row>
            {order.payment_reference && (
              <Row label="کد پیگیری">
                <span className="font-mono tabular" dir="ltr">
                  {order.payment_reference}
                </span>
              </Row>
            )}
            {order.paid_at && (
              <Row label="زمان پرداخت">{formatDateTime(order.paid_at)}</Row>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="font-bold text-[var(--text-primary)]">خلاصه مبالغ</h3>
          </CardHeader>
          <CardContent className="space-y-2 p-5">
            <SummaryRow label="جمع اقلام" value={fmtMoney(order.subtotal)} />
            {parseFloat(order.discount_amount) > 0 && (
              <SummaryRow
                label="تخفیف"
                value={'-' + fmtMoney(order.discount_amount)}
                negative
              />
            )}
            {parseFloat(order.tax_amount) > 0 && (
              <SummaryRow label="مالیات" value={fmtMoney(order.tax_amount)} />
            )}
            {parseFloat(order.shipping_amount) > 0 ? (
              <SummaryRow
                label={order.shipping_method_name ? `هزینه ارسال (${order.shipping_method_name})` : 'هزینه ارسال'}
                value={fmtMoney(order.shipping_amount)}
              />
            ) : order.shipping_method_name ? (
              <SummaryRow
                label={`ارسال (${order.shipping_method_name})`}
                value="رایگان"
              />
            ) : null}
            <div
              className="pt-2 mt-2 flex items-baseline justify-between"
              style={{ borderTop: '1px dashed var(--border-primary)' }}
            >
              <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                مبلغ نهایی
              </span>
              <span className="text-[18px] font-extrabold tabular text-[var(--text-primary)]">
                {fmtMoney(order.total_amount)}
                <span className="text-[10px] text-[var(--text-tertiary)] ms-1">
                  تومان
                </span>
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Customer note ──────────────────────────────────── */}
      {order.customer_note && (
        <Card>
          <CardContent className="p-5 flex items-start gap-3">
            <FileText
              size={16}
              className="flex-shrink-0 mt-0.5 text-[var(--text-tertiary)]"
            />
            <div>
              <div className="text-xs font-semibold text-[var(--text-tertiary)] uppercase mb-1">
                یادداشت مشتری
              </div>
              <p className="text-sm leading-relaxed">{order.customer_note}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <CancelOrderDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        loading={isPending}
      />
    </div>
  );
}

// ─── helpers ──────────────────────────────────────────────────────

function StatusTimeline({ order }: { order: CustomerOrderDetail }) {
  const currentIdx = STATUS_TIMELINE.indexOf(order.status);
  // اگر status not in timeline (مثل pending_payment, cancelled, refunded), show nothing
  if (currentIdx < 0 && order.status !== 'pending_payment') return null;

  // اگر pending_payment، فقط timeline را به‌صورت "هیچ کدام فعال نشده" نشان بدهیم
  const reached = (idx: number) =>
    order.status === 'pending_payment' ? false : idx <= currentIdx;

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start gap-2 overflow-x-auto">
          {STATUS_TIMELINE.map((status, i) => {
            const isActive = reached(i);
            const isLast = i === STATUS_TIMELINE.length - 1;
            const Icon = STATUS_ICONS[status];
            return (
              <div key={status} className="flex items-start flex-1 min-w-[80px]">
                <div className="flex flex-col items-center gap-1.5 flex-1">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
                    style={{
                      background: isActive
                        ? 'var(--color-brand-600)'
                        : 'var(--bg-tertiary)',
                      color: isActive ? 'white' : 'var(--text-tertiary)',
                    }}
                  >
                    <Icon size={16} />
                  </div>
                  <span
                    className="text-[10px] font-semibold text-center leading-tight"
                    style={{
                      color: isActive
                        ? 'var(--color-brand-700)'
                        : 'var(--text-tertiary)',
                    }}
                  >
                    {ORDER_STATUS_LABELS[status].label}
                  </span>
                </div>
                {!isLast && (
                  <div
                    className="h-0.5 flex-1 mt-[18px]"
                    style={{
                      background: i < currentIdx
                        ? 'var(--color-brand-600)'
                        : 'var(--border-primary)',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 text-sm">
      <span className="text-[var(--text-tertiary)] text-xs">{label}</span>
      <span className="text-[var(--text-primary)] font-medium">{children}</span>
    </div>
  );
}

function SummaryRow({
  label, value, negative,
}: {
  label: string;
  value: string;
  negative?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between text-sm">
      <span className="text-[var(--text-tertiary)] text-xs">{label}</span>
      <span
        className="font-semibold tabular"
        style={{ color: negative ? 'var(--danger)' : 'var(--text-primary)' }}
      >
        {value}
      </span>
    </div>
  );
}

// transition primary یا secondary — primary = "next happy step"
function isPrimaryTransition(
  current: CustomerOrderStatus,
  next: CustomerOrderStatus,
): boolean {
  const happyPath: Record<CustomerOrderStatus, CustomerOrderStatus | null> = {
    pending_payment: 'paid',
    paid: 'preparing',
    preparing: 'shipped',
    shipped: 'delivered',
    delivered: null,
    cancelled: null,
    refunded: null,
  };
  return happyPath[current] === next;
}
