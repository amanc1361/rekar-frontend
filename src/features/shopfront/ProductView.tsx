'use client';

import {emitGrowthEvent} from './GrowthUI';
import {useFavorites} from './favorites';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Minus, Plus } from 'lucide-react';
import type { ProductDetail } from './api';
import { fa, useCart } from './cart';

export function ProductView({ sub, base, p, designed=false, preview=false }: { sub: string; base: string; p: ProductDetail; designed?: boolean; preview?: boolean }) {
  const cart = useCart(sub);
 const favorites=useFavorites(sub);
  // ویژگی‌ها: برای هر نام، مقادیر ممکن
  const attrs = useMemo(() => {
    const m = new Map<string, string[]>();
    p.variants.forEach((v) => v.attributes.forEach((a) => { const l = m.get(a.name) ?? []; if (!l.includes(a.value)) l.push(a.value); m.set(a.name, l); }));
    return [...m.entries()];
  }, [p]);
  const first = p.variants.find((v) => Number(v.available) > 0 && v.price) ?? p.variants[0];
  const [pick, setPick] = useState<Record<string, string>>(() => Object.fromEntries((first?.attributes ?? []).map((a) => [a.name, a.value])));
  const variant = p.variants.find((v) => v.attributes.every((a) => pick[a.name] === a.value)) ?? (attrs.length === 0 ? p.variants[0] : undefined);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [img, setImg] = useState(0);
  const avail = variant ? Number(variant.available) : 0;
  const price = variant?.price ? Number(variant.price) : 0;
  const images = variant?.image ? [variant.image, ...p.images.filter((x) => x !== variant.image)] : p.images;
  const add = () => {
    if (preview || !variant || !price || avail <= 0) return;
    cart.add({ variant_id: variant.id, product_id: p.id, title: p.title, variant: variant.attributes.map((a) => a.value).join(' / '), price, qty, max: avail, image: images[0] ?? '' });
    setAdded(true);emitGrowthEvent("add_cart",p.id); window.setTimeout(() => setAdded(false), 2500);
  };
  return (
    <div className={designed ? "ds-product-detail" : "grid grid-cols-1 gap-8 md:grid-cols-2"}>
      <div className={designed ? "ds-detail-gallery" : ""}>
        <div className="aspect-square overflow-hidden rounded-2xl bg-neutral-100">
          {images[img] ? <img src={images[img]} alt={p.title} loading="eager" fetchPriority="high" decoding="async" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-neutral-400">بدون تصویر</div>}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {images.map((u, i) => <button key={u} onClick={() => setImg(i)} aria-label={`تصویر ${i + 1}`} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === img ? 'border-neutral-900' : 'border-transparent'}`}><img src={u} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /></button>)}
          </div>
        )}
      </div>
      <div className={`space-y-5 ${designed ? "ds-detail-copy" : ""}`}>
        <div>{p.category && <div className="text-sm text-neutral-500">{p.category}</div>}<button type="button" className="rounded border p-2" disabled={preview} onClick={()=>favorites.toggle({id:p.id,code:p.code,title:p.title,short_desc:p.description.slice(0,140),category:p.category,image:p.images[0] || "",min_price:variant?.price || null,available:String(avail),is_featured:false,variants:p.variants.length})}>{favorites.products.some(item=>item.id===p.id)?"حذف از علاقه‌مندی‌ها":"افزودن به علاقه‌مندی‌ها"}</button><h1 className="mt-1 text-2xl font-bold">{p.title}</h1></div>
        <div className="text-2xl font-black">{price ? <>{fa(price)} <span className="text-sm font-normal text-neutral-500">ریال</span></> : <span className="text-base text-neutral-500">قیمت ندارد</span>}</div>
        {attrs.map(([name, values]) => (
          <div key={name}>
            <div className="mb-2 text-sm font-medium">{name}: <span className="text-neutral-500">{pick[name]}</span></div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={name}>
              {values.map((val) => {
                const ok = p.variants.some((v) => v.attributes.some((a) => a.name === name && a.value === val) && Number(v.available) > 0);
                return (
                  <button key={val} role="radio" aria-checked={pick[name] === val} onClick={() => { setPick({ ...pick, [name]: val }); setQty(1); }}
                    className={`rounded-lg border px-4 py-2 text-sm ${pick[name] === val ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300'} ${ok ? '' : 'opacity-40 line-through'}`}>{val}</button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="text-sm">{!variant ? <span className="text-amber-600">این ترکیب موجود نیست</span> : avail > 0 ? <span className="text-emerald-600">موجود در انبار</span> : <span className="text-rose-600">ناموجود</span>}</div>
        {variant && avail > 0 && price > 0 && (
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-neutral-300">
              <button aria-label="افزایش" onClick={() => setQty(Math.min(qty + 1, avail))} className="p-3"><Plus size={16} /></button>
              <span className="w-10 text-center tabular-nums" aria-label="تعداد">{qty.toLocaleString('fa-IR')}</span>
              <button aria-label="کاهش" onClick={() => setQty(Math.max(1, qty - 1))} className="p-3"><Minus size={16} /></button>
            </div>
            <button disabled={preview} onClick={add} className="h-12 flex-1 rounded-xl bg-neutral-900 font-semibold text-white hover:bg-neutral-800">افزودن به سبد خرید</button>
          </div>
        )}
        {added && <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><Check size={16} /> به سبد اضافه شد — <Link href={`${base}/cart`} className="font-semibold underline">مشاهده‌ی سبد</Link></div>}
        {p.description && <div className="whitespace-pre-line border-t border-neutral-200 pt-5 text-sm leading-7 text-neutral-700">{p.description}</div>}
      </div>
    </div>
  );
}
