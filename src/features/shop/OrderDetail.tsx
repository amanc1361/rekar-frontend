'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { ShipmentEditor,ShipmentTracking,GrowthStyles } from '@/features/shopfront/GrowthUI';
import { shipmentAction } from './growth-actions';
import { useRouter } from 'next/navigation';
import { FileText, Receipt } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { confirmOrderRefundAction, markOrderPaidAction, returnOrderAction, setOrderStatusAction, type ShopOrder } from './actions';
import { NEXT, PAYMENT_LABEL, STATUS_LABEL, STATUS_VARIANT } from './labels';

const fa = (v: string | number) => Number(v || 0).toLocaleString('fa-IR');

export function OrderDetail({ tenantId, order: initial }: { tenantId: string; order: ShopOrder }) {
  const router = useRouter();
  const [o, setO] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [ref, setRef] = useState('');
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<{ status: 'success'; data: ShopOrder } | { status: 'error'; message: string }>) => start(async () => {
    setError(null);
    const r = await fn();
    if (r.status === 'error') return setError(r.message);
    setO(r.data);
    router.refresh();
  });
  const go = async (to: ShopOrder['status'], label: string, danger?: boolean) => {
    if (danger && !(await confirmAction(`«${label}» برای سفارش ${fa(o.order_number)}؟`))) return;
    act(() => setOrderStatusAction(tenantId, o.id, to));
  };
  const canMarkPaid = o.payment_method === 'online' && (o.status === 'pending_payment' || o.status === 'expired');
  const canReturn = Boolean(o.invoice_id && !o.return_id && !['cancelled', 'expired', 'pending_payment'].includes(o.status));
  const createReturn = async () => {
    if (!(await confirmAction(`همه‌ی کالاهای سفارش ${fa(o.order_number)} برگشت داده شوند؟ موجودی و سند حسابداری معکوس ثبت می‌شود.`))) return;
    act(() => returnOrderAction(tenantId, o.id, crypto.randomUUID(), `برگشت کامل سفارش آنلاین ${o.order_number}`));
  };
  const confirmRefund = async () => {
    if (o.payment_method === 'online' && !ref.trim()) {
      setError('شماره پیگیری بازپرداخت بانکی را وارد کنید.');
      return;
    }
    if (!(await confirmAction(`تأیید می‌کنید مبلغ ${fa(o.refund_amount)} ریال واقعاً به مشتری بازپرداخت شده است؟`))) return;
    act(() => confirmOrderRefundAction(tenantId, o.id, ref));
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold">سفارش {fa(o.order_number)}</h1>
        <Badge variant={STATUS_VARIANT[o.status]}>{STATUS_LABEL[o.status]}</Badge>
        <span className="text-sm text-[var(--text-tertiary)]">{new Date(o.created_at).toLocaleString('fa-IR')} — {PAYMENT_LABEL[o.payment_method]}</span>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card><CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]"><tr><th className="p-3 text-start">کالا</th><th className="p-3">مقدار</th><th className="p-3 text-end">فی</th><th className="p-3 text-end">مبلغ</th></tr></thead>
              <tbody>{o.lines.map((l) => (
                <tr key={l.variant_id} className="border-t border-[var(--border-secondary)]"><td className="p-3">{l.item_name}</td><td className="p-3 text-center">{fa(l.quantity)}</td>
                  <td className="p-3 text-end tabular-nums">{fa(l.unit_price)}</td><td className="p-3 text-end tabular-nums">{fa(l.line_total)}</td></tr>
              ))}</tbody>
              <tfoot className="text-sm">
                <tr className="border-t border-[var(--border-secondary)]"><td colSpan={3} className="p-3">جمع کالاها</td><td className="p-3 text-end tabular-nums">{fa(o.subtotal)}</td></tr>
                {Number(o.discount_amount || 0)>0 && <tr><td colSpan={3} className="p-3">تخفیف ({o.coupon_code})</td><td className="p-3 text-end">{fa(o.discount_amount || '0')}</td></tr>}
                {(o.shipping_name || Number(o.shipping_cost) > 0) && <tr><td colSpan={3} className="p-3">ارسال ({o.shipping_name || '—'})</td><td className="p-3 text-end tabular-nums">{fa(o.shipping_cost)}</td></tr>}
                <tr className="font-bold"><td colSpan={3} className="p-3">مبلغ کل</td><td className="p-3 text-end tabular-nums">{fa(o.total)} ریال</td></tr>
              </tfoot>
            </table>
          </CardContent></Card>
          <Card><CardContent className="space-y-1 p-4 text-sm">
            <GrowthStyles/><ShipmentTracking order={o}/><h2 className="mb-2 font-semibold">مشتری و نشانی</h2>
            <div>{o.customer_name} — <span dir="ltr">{o.mobile}</span>{o.email && <> — {o.email}</>}</div>
            <div>{[o.province, o.city].filter(Boolean).join('، ')} — {o.address}{o.postal_code && <> — کد پستی {o.postal_code}</>}</div>
            {o.note && <div className="text-[var(--text-secondary)]">توضیح مشتری: {o.note}</div>}
          </CardContent></Card>
        </div>
        <div className="space-y-4">
          <Card><CardContent className="space-y-3 p-4">
            <ShipmentEditor order={o} onSave={async(value)=>{const r=await shipmentAction(tenantId,o.id,value);if(r.status==="error")throw new Error(r.message);router.refresh();}}/><h2 className="font-semibold">مرحله‌ی بعد</h2>
            {(NEXT[o.status] ?? []).length === 0 && <p className="text-sm text-[var(--text-tertiary)]">اقدامی باقی نمانده است.</p>}
            <div className="flex flex-col gap-2">
              {(NEXT[o.status] ?? []).map((n) => (
                <Button key={n.to} variant={n.danger ? 'outline' : 'primary'} disabled={pending} onClick={() => go(n.to, n.label, n.danger)}>{n.label}</Button>
              ))}
            </div>
            {o.payment_method === 'cod' && o.status === 'processing' && <p className="text-xs text-[var(--text-tertiary)]">با «ثبت ارسال» فاکتور فروش صادر و کالا از انبار خارج می‌شود؛ با «ثبت تحویل» وجه دریافت می‌شود.</p>}
            {canMarkPaid && (
              <div className="space-y-2 border-t border-[var(--border-secondary)] pt-3">
                <p className="text-xs text-[var(--text-secondary)]">پرداخت خارج از درگاه (مثلاً کارت‌به‌کارت) تأیید شد؟ شماره‌ی پیگیری را ثبت کنید:</p>
                <input value={ref} onChange={(e) => setRef(e.target.value)} aria-label="شماره‌ی پیگیری پرداخت" dir="ltr"
                  className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm" />
                <Button className="w-full" variant="outline" disabled={pending || !ref.trim()} onClick={() => act(() => markOrderPaidAction(tenantId, o.id, ref.trim()))}>ثبت پرداخت</Button>
              </div>
            )}
            {canReturn && (
              <div className="space-y-2 border-t border-[var(--border-secondary)] pt-3">
                <p className="text-xs text-[var(--text-secondary)]">برگشت کامل، رسید انبار و سند حسابداری معکوس را ثبت می‌کند. بازپرداخت وجه در مرحله‌ی جداگانه تأیید می‌شود.</p>
                <Button className="w-full" variant="outline" disabled={pending} onClick={createReturn}>ثبت برگشت کامل سفارش</Button>
              </div>
            )}
            {o.refund_status === 'pending' && (
              <div className="space-y-2 border-t border-[var(--border-secondary)] pt-3">
                <Alert variant="warning">مبلغ {fa(o.refund_amount)} ریال در انتظار بازپرداخت واقعی به مشتری است.</Alert>
                {o.payment_method === 'online' && <input value={ref} onChange={(e) => setRef(e.target.value)} aria-label="شماره پیگیری بازپرداخت" dir="ltr"
                  placeholder="شماره پیگیری بازپرداخت بانکی"
                  className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm" />}
                <Button className="w-full" variant="primary" disabled={pending} onClick={confirmRefund}>تأیید بازپرداخت وجه</Button>
              </div>
            )}
          </CardContent></Card>
          <Card><CardContent className="space-y-2 p-4 text-sm">
            <h2 className="font-semibold">اسناد</h2>
            {o.paid_at && <div>پرداخت: {new Date(o.paid_at).toLocaleString('fa-IR')}</div>}
            {o.invoice_id ? <Link className="flex items-center gap-1.5 text-[var(--color-brand-600)] hover:underline" href={`/tenants/${tenantId}/store/invoices/sale/${o.invoice_id}`}><FileText size={14} /> فاکتور فروش</Link>
              : <div className="text-[var(--text-tertiary)]">فاکتور: هنوز صادر نشده</div>}
            {o.receipt_id ? <Link className="flex items-center gap-1.5 text-[var(--color-brand-600)] hover:underline" href={`/tenants/${tenantId}/treasury/vouchers/receipt/${o.receipt_id}`}><Receipt size={14} /> قبض دریافت</Link>
              : <div className="text-[var(--text-tertiary)]">قبض دریافت: هنوز ثبت نشده</div>}
            {o.return_id && <Link className="flex items-center gap-1.5 text-[var(--color-brand-600)] hover:underline" href={`/tenants/${tenantId}/store/returns/sale/${o.return_id}`}><FileText size={14} /> برگشت از فروش</Link>}
            {o.refund_id && <Link className="flex items-center gap-1.5 text-[var(--color-brand-600)] hover:underline" href={`/tenants/${tenantId}/treasury/vouchers/payment/${o.refund_id}`}><Receipt size={14} /> قبض استرداد وجه</Link>}
            {o.refund_status === 'completed' && <div className="text-xs text-[var(--color-success-600)]">بازپرداخت تکمیل شد{o.refund_reference ? ` — پیگیری: ${o.refund_reference}` : ''}</div>}
          </CardContent></Card>
        </div>
      </div>
    </div>
  );
}
