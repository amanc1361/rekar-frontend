'use client';

import {ShipmentTracking} from "./GrowthUI";
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { trackOrder, type PublicOrder } from './api';
import { fa } from './cart';

const STATUS: Record<string, string> = { pending_payment: 'در انتظار پرداخت', paid: 'پرداخت‌شده', processing: 'در حال آماده‌سازی', shipped: 'ارسال‌شده',
  delivered: 'تحویل‌شده', cancelled: 'لغوشده', expired: 'منقضی (پرداخت نشد)' };

export function OrderTrack({ sub, number }: { sub: string; number: string }) {
  const sp = useSearchParams();
  const [mobile, setMobile] = useState('');
  const [o, setO] = useState<PublicOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (m: string, showError = true) => {
    if (showError) setError(null);
    const r = await trackOrder(sub, number, m);
    if (r.status === 'error') { if (showError) setError(r.message); return; }
    setO(r.data);
  }, [sub, number]);
  useEffect(() => {
    let m = '';
    try { m = sessionStorage.getItem(`rekar.order.${sub}.${number}`) ?? ''; } catch { /* */ }
    if (m) setMobile(m);
    void load(m, Boolean(m));
  }, [sub, number, load]);
  const paid = sp.get('paid');
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {sp.get('placed') && <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-800">سفارش شما ثبت شد. شماره‌ی سفارش: <b>{Number(number).toLocaleString('fa-IR')}</b></div>}
      {paid === '1' && <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-800">پرداخت با موفقیت انجام شد{sp.get('ref') && <> — کد پیگیری <b dir="ltr">{sp.get('ref')}</b></>}.</div>}
      {paid === '0' && <div className="rounded-2xl bg-rose-50 p-4 text-rose-800">پرداخت انجام نشد. سفارش تا پایان مهلت پرداخت محفوظ است؛ می‌توانید دوباره سفارش دهید.</div>}
      {!o && (
        <form onSubmit={(e) => { e.preventDefault(); void load(mobile); }} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
          <h1 className="font-semibold">پیگیری سفارش {Number(number).toLocaleString('fa-IR')}</h1>
          <label className="block space-y-1 text-sm"><span>موبایل ثبت‌شده در سفارش</span>
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} dir="ltr" inputMode="tel" className="h-11 w-full rounded-xl border border-neutral-300 px-3" /></label>
          {error && <div role="alert" className="text-sm text-rose-700">{error}</div>}
          <button className="h-11 w-full rounded-xl bg-neutral-900 text-white">نمایش سفارش</button>
        </form>
      )}
      {o && (
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between"><h1 className="text-lg font-bold">سفارش {o.order_number.toLocaleString('fa-IR')}</h1>
            <span className="rounded-full bg-neutral-100 px-3 py-1 text-sm">{STATUS[o.status] ?? o.status}</span></div>
          <ul className="divide-y divide-neutral-100 text-sm">{o.lines.map((l) => (
            <li key={l.variant_id} className="flex justify-between py-2"><span>{l.item_name} × {Number(l.quantity).toLocaleString('fa-IR')}</span><span className="tabular-nums">{fa(l.line_total)}</span></li>
          ))}</ul>
          <div className="space-y-1 border-t border-neutral-200 pt-3 text-sm">
            <div className="flex justify-between"><span>ارسال {o.shipping_name && `(${o.shipping_name})`}</span><span>{Number(o.shipping_cost) ? fa(o.shipping_cost) : 'رایگان'}</span></div>
            <div>{Number(o.discount_amount || 0)>0 && <p>تخفیف {o.coupon_code}: {fa(o.discount_amount || "0")} ریال</p>}</div><div className="flex justify-between text-base font-bold"><span>مبلغ کل</span><span>{fa(o.total)} ریال</span></div>
          </div>
          <ShipmentTracking order={o}/><div className="text-sm text-neutral-600">{o.customer_name} — {o.city}، {o.address}</div>
        </div>
      )}
    </div>
  );
}
