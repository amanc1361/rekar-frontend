'use client';

import Link from 'next/link';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { fa, useCart } from './cart';

export function CartView({ sub, base }: { sub: string; base: string }) {
  const c = useCart(sub);
  if (c.lines.length === 0) return (
    <div className="py-20 text-center"><p className="text-neutral-500">سبد خرید شما خالی است</p>
      <Link href={base || '/'} className="mt-4 inline-block rounded-xl bg-neutral-900 px-6 py-3 text-white">مشاهده‌ی محصولات</Link></div>
  );
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
        {c.lines.map((l) => (
          <li key={l.variant_id} className="flex gap-4 p-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100">{l.image && <img src={l.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}</div>
            <div className="min-w-0 flex-1">
              <Link href={`${base}/products/${l.product_id}`} className="font-medium hover:underline">{l.title}</Link>
              {l.variant && <div className="text-sm text-neutral-500">{l.variant}</div>}
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center rounded-lg border border-neutral-300">
                  <button aria-label={`افزایش ${l.title}`} onClick={() => c.setQty(l.variant_id, l.qty + 1)} className="p-2"><Plus size={14} /></button>
                  <span className="w-8 text-center text-sm tabular-nums">{l.qty.toLocaleString('fa-IR')}</span>
                  <button aria-label={`کاهش ${l.title}`} onClick={() => c.setQty(l.variant_id, l.qty - 1)} className="p-2"><Minus size={14} /></button>
                </div>
                <div className="font-semibold tabular-nums">{fa(l.qty * l.price)}</div>
              </div>
            </div>
            <button aria-label={`حذف ${l.title}`} onClick={() => c.remove(l.variant_id)} className="self-start p-1 text-neutral-400 hover:text-rose-600"><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
      <div className="h-fit space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="flex justify-between"><span>جمع سبد</span><b className="tabular-nums">{fa(c.subtotal)} ریال</b></div>
        <p className="text-xs text-neutral-500">هزینه‌ی ارسال در مرحله‌ی بعد محاسبه می‌شود.</p>
        <Link href={`${base}/checkout`} className="block rounded-xl bg-neutral-900 py-3 text-center font-semibold text-white">ادامه‌ی خرید</Link>
      </div>
    </div>
  );
}
