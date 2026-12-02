'use client';

import {CouponEntry,emitGrowthEvent,type Quote} from './GrowthUI';
import {createGrowthAPI} from './growth-client';
import { useEffect, useState,useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { placeOrder, requestOtp, startPayment, type CustomerProfile, type ShippingOption, type ShopInfo } from './api';
import { fa, useCart } from './cart';

const cost = (m: ShippingOption | undefined, subtotal: number) => {
  if (!m || m.cost_type === 'free') return 0;
  if (m.free_above && subtotal >= Number(m.free_above)) return 0;
  return Number(m.base_cost);
};

export function Checkout({ sub, base, info, shipping }: { sub: string; base: string; info: ShopInfo; shipping: ShippingOption[] }) {
  const router = useRouter();
 const api=useMemo(()=>createGrowthAPI(sub),[sub]);
 const [couponCode,setCouponCode]=useState('');const [quote,setQuote]=useState<Quote|null>(null);
  const cart = useCart(sub);
  const [f, setF] = useState({ customer_name: '', mobile: '', email: '', province: '', city: '', address: '', postal_code: '', note: '' });
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [ship, setShip] = useState(shipping[0]?.id ?? '');
  const [pay, setPay] = useState<'online' | 'cod'>(info.online_payment ? 'online' : 'cod');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reqId] = useState(() => crypto.randomUUID());
 const quoteSignature=JSON.stringify({lines:cart.lines.map(l=>({variant_id:l.variant_id,quantity:String(l.qty)})),shipping_method_id:ship || null});
 useEffect(()=>{emitGrowthEvent("checkout")},[]);
 useEffect(()=>{if(!couponCode)return;let active=true;void api<Quote>("quote",{method:"POST",body:{...JSON.parse(quoteSignature),coupon_code:couponCode}}).then(value=>{if(active)setQuote(value)}).catch(error=>{if(active){setQuote(null);setCouponCode("");setError(error.message)}});return()=>{active=false}},[api,couponCode,quoteSignature]);
  // پرداخت در محل: تأیید موبایل با کد پیامکی
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  useEffect(() => {
    let active = true;
    fetch(`/api/storefront/customer/profile?sub=${encodeURIComponent(sub)}`, { cache: 'no-store' })
      .then(async (response) => response.ok ? response.json() : null)
      .then((payload) => {
        const next = payload?.success ? payload.data as CustomerProfile : null;
        if (!active || !next) return;
        setProfile(next);
        const address = next.addresses[0];
        setF((current) => ({ ...current, customer_name: next.customer_name, mobile: next.mobile, email: next.email,
          province: address?.province || '', city: address?.city || '', address: address?.address || '', postal_code: address?.postal_code || '' }));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [sub]);
  const chooseAddress = (index: number) => {
    const address = profile?.addresses[index];
    if (!address) return;
    setF((current) => ({ ...current, province: address.province, city: address.city, address: address.address, postal_code: address.postal_code }));
  };
  const sendOtp = async () => {
    setError(null); setOtpBusy(true);
    const r = await requestOtp(sub, f.mobile);
    setOtpBusy(false);
    if (r.status === 'error') return setError(r.message);
    setOtpSent(true);
  };
  const method = shipping.find((m) => m.id === ship);
  const shipCost = cost(method, cart.subtotal);
  if (cart.lines.length === 0) return <div className="py-20 text-center text-neutral-500">سبد خرید خالی است. <Link href={base || '/'} className="underline">بازگشت به فروشگاه</Link></div>;
  if (!info.online_payment && !info.cash_on_delivery) return <div className="py-20 text-center text-neutral-500">این فروشگاه در حال حاضر سفارش نمی‌پذیرد.</div>;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setBusy(true);
    const r = await placeOrder(sub, { ...f,coupon_code:couponCode, client_request_id: reqId, shipping_method_id: ship || null, payment_method: pay, otp_code: pay === 'cod' ? otp.trim() : '',
      lines: cart.lines.map((l) => ({ variant_id: l.variant_id, quantity: String(l.qty) })) });
    if (r.status === 'error') { setBusy(false); return setError(r.message); }
    try { sessionStorage.setItem(`rekar.order.${sub}.${r.data.order_number}`, r.data.mobile); } catch { /* */ }
    cart.clear();
    if (pay === 'online') {
      const p = await startPayment(sub, r.data.id);
      if (p.status === 'success' && p.data.redirect_url) { window.location.href = p.data.redirect_url; return; }
      router.push(`${base}/orders/${r.data.order_number}?paid=0&error=${encodeURIComponent(p.status === 'error' ? p.message : 'GATEWAY')}`);
      return;
    }
    router.push(`${base}/orders/${r.data.order_number}?placed=1`);
  };
  const inp = 'h-11 w-full rounded-xl border border-neutral-300 bg-white px-3';
  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="font-semibold">مشخصات و نشانی</h2>
        {error && <div role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm"><span>نام و نام خانوادگی *</span><input required value={f.customer_name} onChange={set('customer_name')} className={inp} autoComplete="name" /></label>
          <label className="space-y-1 text-sm"><span>موبایل *</span><input required readOnly={Boolean(profile)} value={f.mobile} onChange={set('mobile')} className={`${inp} read-only:bg-neutral-100 read-only:text-neutral-600`} inputMode="tel" dir="ltr" placeholder="09123456789" autoComplete="tel" /></label>
          {profile && profile.addresses.length > 0 && <div className="space-y-2 sm:col-span-2"><span className="text-sm">نشانی‌های خریدهای قبلی</span><div className="flex flex-wrap gap-2">{profile.addresses.map((address, index) => <button key={`${address.city}-${address.address}-${index}`} type="button" onClick={() => chooseAddress(index)} className="rounded-xl border border-neutral-300 px-3 py-2 text-sm hover:border-neutral-900">{address.city}، {address.address}</button>)}</div></div>}
          <label className="space-y-1 text-sm"><span>استان</span><input value={f.province} onChange={set('province')} className={inp} /></label>
          <label className="space-y-1 text-sm"><span>شهر *</span><input required value={f.city} onChange={set('city')} className={inp} /></label>
          <label className="space-y-1 text-sm sm:col-span-2"><span>نشانی کامل *</span><textarea required value={f.address} onChange={set('address')} rows={2} className="w-full rounded-xl border border-neutral-300 bg-white p-3" /></label>
          <label className="space-y-1 text-sm"><span>کد پستی</span><input value={f.postal_code} onChange={set('postal_code')} className={inp} inputMode="numeric" dir="ltr" /></label>
          <label className="space-y-1 text-sm"><span>ایمیل</span><input type="email" value={f.email} onChange={set('email')} className={inp} dir="ltr" /></label>
          <label className="space-y-1 text-sm sm:col-span-2"><span>توضیح سفارش</span><textarea value={f.note} onChange={set('note')} rows={2} className="w-full rounded-xl border border-neutral-300 bg-white p-3" /></label>
        </div>
        {shipping.length > 0 && (
          <fieldset className="space-y-2"><legend className="mb-2 font-semibold">روش ارسال</legend>
            {shipping.map((m) => (
              <label key={m.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${ship === m.id ? 'border-neutral-900' : 'border-neutral-200'}`}>
                <input type="radio" name="ship" checked={ship === m.id} onChange={() => setShip(m.id)} />
                <span className="flex-1">{m.name}{m.estimated_days && <span className="text-xs text-neutral-500"> — {m.estimated_days}</span>}</span>
                <span className="text-sm">{cost(m, cart.subtotal) === 0 ? 'رایگان' : `${fa(cost(m, cart.subtotal))} ریال`}</span>
              </label>
            ))}
          </fieldset>
        )}
        <fieldset className="space-y-2"><legend className="mb-2 font-semibold">روش پرداخت</legend>
          {info.online_payment && <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${pay === 'online' ? 'border-neutral-900' : 'border-neutral-200'}`}><input type="radio" name="pay" checked={pay === 'online'} onChange={() => setPay('online')} /> پرداخت آنلاین (درگاه بانکی)</label>}
          {info.cash_on_delivery && <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${pay === 'cod' ? 'border-neutral-900' : 'border-neutral-200'}`}><input type="radio" name="pay" checked={pay === 'cod'} onChange={() => setPay('cod')} /> پرداخت در محل</label>}
          {pay === 'cod' && !profile && (
            <div className="space-y-2 rounded-xl bg-neutral-50 p-3 text-sm">
              <p className="text-neutral-600">برای سفارش با پرداخت در محل، شماره‌ی موبایل را با کد پیامکی تأیید کنید.</p>
              <div className="flex gap-2">
                <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="کد ۵ رقمی" aria-label="کد تأیید" inputMode="numeric" dir="ltr" maxLength={5}
                  className="h-11 w-32 rounded-xl border border-neutral-300 px-3 text-center tracking-widest" />
                <button type="button" onClick={sendOtp} disabled={otpBusy || !/^(\+98|0)?9\d{9}$/.test(f.mobile.replace(/[^\d+]/g, ''))}
                  className="h-11 rounded-xl border border-neutral-900 px-4 font-medium disabled:opacity-40">{otpBusy ? 'در حال ارسال…' : otpSent ? 'ارسال دوباره‌ی کد' : 'ارسال کد تأیید'}</button>
              </div>
              {otpSent && <p className="text-emerald-700">کد به {f.mobile} پیامک شد (۱۰ دقیقه اعتبار دارد).</p>}
            </div>
          )}
        </fieldset>
      </div>
      <div className="h-fit space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <CouponEntry discount={quote?.discount_amount} onClear={()=>{setCouponCode("");setQuote(null)}} onApply={async(code)=>{const value=await api<Quote>("quote",{method:"POST",body:{...JSON.parse(quoteSignature),coupon_code:code}});setCouponCode(code);setQuote(value)}}/><h2 className="font-semibold">سفارش شما</h2>
        {cart.lines.map((l) => <div key={l.variant_id} className="flex justify-between text-sm"><span>{l.title}{l.variant && ` (${l.variant})`} × {l.qty.toLocaleString('fa-IR')}</span><span className="tabular-nums">{fa(l.qty * l.price)}</span></div>)}
        <div className="flex justify-between border-t border-neutral-200 pt-3 text-sm"><span>ارسال</span><span className="tabular-nums">{shipCost ? fa(shipCost) : 'رایگان'}</span></div>
        <div className="flex justify-between text-lg font-bold"><span>مبلغ قابل پرداخت</span><span className="tabular-nums">{fa(quote?Number(quote.total):cart.subtotal + shipCost)} ریال</span></div>
        <button type="submit" disabled={busy || (pay === 'cod' && !profile && otp.trim().length !== 5)} className="h-12 w-full rounded-xl bg-neutral-900 font-semibold text-white disabled:opacity-60">{busy ? 'در حال ثبت…' : pay === 'online' ? 'پرداخت و ثبت سفارش' : 'ثبت سفارش'}</button>
      </div>
    </form>
  );
}
