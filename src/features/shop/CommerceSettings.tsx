'use client';

// تنظیمات فروش و پرداخت فروشگاه آنلاین: انبار، فهرست قیمت، حساب‌های دریافت، مهلت پرداخت

import { useState } from 'react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { saveShopSettingsAction, type ShopSettings } from './actions';

type Opt = { id: string; title: string };

export function CommerceSettings({ tenantId, initial, warehouses, priceLists, bankAccounts, cashAccounts }: {
  tenantId: string; initial: ShopSettings; warehouses: Opt[]; priceLists: Opt[]; bankAccounts: Opt[]; cashAccounts: Opt[];
}) {
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const sel = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
  const save = async () => {
    setBusy(true); setMsg(null);
    const r = await saveShopSettingsAction(tenantId, { warehouse_id: v.warehouse_id, price_list_id: v.price_list_id, bank_account_id: v.bank_account_id,
      cod_cash_account_id: v.cod_cash_account_id, order_expiry_minutes: v.order_expiry_minutes, auto_list_products: v.auto_list_products });
    setBusy(false);
    setMsg(r.status === 'success' ? { ok: true, text: 'ذخیره شد' } : { ok: false, text: r.message });
    if (r.status === 'success') setV(r.data);
  };
  const field = (label: string, el: React.ReactNode, hint?: string) => (
    <label className="block space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">{label}</span>{el}{hint && <span className="block text-[11px] text-[var(--text-tertiary)]">{hint}</span>}</label>
  );
  return (
    <Card><CardContent className="space-y-4 p-5">
      <div><h2 className="font-semibold">فروش و پرداخت</h2>
        <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">سفارش‌ها از این انبار برداشت و با این فهرست قیمت فروخته می‌شوند؛ وجه هر سفارش به حساب‌های زیر در خزانه‌داری ثبت می‌شود.</p></div>
      {msg && <Alert variant={msg.ok ? 'success' : 'danger'}>{msg.text}</Alert>}
      {!v.warehouse_id && <Alert variant="warning">تا انبار فروشگاه انتخاب نشود، فروشگاه به مشتریان نمایش داده نمی‌شود.</Alert>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {field('انبار فروشگاه', <select aria-label="انبار فروشگاه" value={v.warehouse_id ?? ''} onChange={(e) => setV({ ...v, warehouse_id: e.target.value || null })} className={sel}>
          <option value="">— انتخاب کنید —</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}</select>)}
        {field('فهرست قیمت', <select aria-label="فهرست قیمت فروشگاه" value={v.price_list_id ?? ''} onChange={(e) => setV({ ...v, price_list_id: e.target.value || null })} className={sel}>
          <option value="">فهرست قیمت پیش‌فرض شرکت</option>{priceLists.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>)}
        {field('حساب دریافت پرداخت آنلاین', <select aria-label="حساب دریافت پرداخت آنلاین" value={v.bank_account_id ?? ''} onChange={(e) => setV({ ...v, bank_account_id: e.target.value || null })} className={sel}>
          <option value="">— انتخاب کنید —</option>{bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select>, 'حساب بانکی که درگاه پرداخت به آن واریز می‌کند')}
        {field('حساب دریافت پرداخت در محل', <select aria-label="حساب دریافت پرداخت در محل" value={v.cod_cash_account_id ?? ''} onChange={(e) => setV({ ...v, cod_cash_account_id: e.target.value || null })} className={sel}>
          <option value="">— انتخاب کنید —</option>{cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select>)}
        {field('مهلت پرداخت سفارش آنلاین (دقیقه)', <input type="number" min={5} max={10080} aria-label="مهلت پرداخت" value={v.order_expiry_minutes}
          onChange={(e) => setV({ ...v, order_expiry_minutes: Number(e.target.value) })} className={sel} />, 'سفارش پرداخت‌نشده پس از این مهلت منقضی و موجودی‌اش آزاد می‌شود')}
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-[var(--border-secondary)] p-3">
        <input type="checkbox" role="switch" aria-label="انتشار خودکار کالاهای جدید" checked={v.auto_list_products}
          onChange={(e) => setV({ ...v, auto_list_products: e.target.checked })} className="mt-1 h-4 w-4" />
        <span><span className="block text-sm font-medium">انتشار خودکار کالاهای جدید</span>
          <span className="mt-1 block text-xs text-[var(--text-tertiary)]">کالای فعال جدید بدون کپی‌سازی مستقیماً از کاتالوگ ریکار در سایت دیده می‌شود. هر کالا را همچنان می‌توانید از صفحه «کالاهای فروشگاه» جداگانه پنهان کنید.</span></span>
      </label>
      <Button onClick={save} loading={busy}>ذخیره</Button>
    </CardContent></Card>
  );
}
