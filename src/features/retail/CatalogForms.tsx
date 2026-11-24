'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import type { CatalogUnit, PriceList, ProductDetail, TaxProfile } from '@/features/inventory/catalog/types';
import type { Warehouse } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { todayIsoDate } from '@/lib/utils/jalali';
import { createRetailCustomerAction, createRetailOpeningAction, createRetailProductAction, finalizeRetailOpeningAction, updateRetailPriceAction } from './actions';
import { retailBase } from './access';

const select = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm';
const panel = 'max-w-3xl space-y-5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5';
const ri = (lists: PriceList[]) => lists.filter((l) => l.is_active && l.currency_code === 'IRR' && !l.base_price_list_id);
function FormMoneyInput({ id, name, defaultValue = '' }: { id: string; name: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  return <>
    <MoneyInput id={id} value={value} onChange={setValue} required />
    <input type="hidden" name={name} value={value} />
  </>;
}

function useSave() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action: () => Promise<boolean | void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    let completed = false;
    try { completed = await action() === true; } catch { setError('ارتباط قطع شد. پیش از تکرار ثبت، فهرست را بررسی کنید.'); }
    finally { if (!completed) { lock.current = false; setBusy(false); } }
  }
  return { busy, error, setError, run };
}
const values = (form: HTMLFormElement) => Object.fromEntries(new FormData(form).entries()) as Record<string, string>;

export function SimpleProductForm({ tenantId, units, priceLists, taxes, nextCode }: {
  tenantId: string; units: CatalogUnit[]; priceLists: PriceList[]; taxes: TaxProfile[]; nextCode: string;
}) {
  const router = useRouter(); const save = useSave();
  const lists = ri(priceLists); const activeUnits = units.filter((u) => u.is_active);
  return <form className={panel} onSubmit={(event) => {
    event.preventDefault(); const f = values(event.currentTarget);
    void save.run(async () => {
      const result = await createRetailProductAction(tenantId, { code: f.code, name: f.name, unitId: f.unitId, barcode: f.barcode, priceListId: f.priceListId, price: f.price, taxProfileId: f.taxProfileId });
      if (result.status === 'error') return save.setError(result.message);
      router.push(`${retailBase(tenantId)}/products/${result.data.id}?created=1`); router.refresh();
      return true;
    });
  }}>
    {!activeUnits.length && <Alert variant="warning">ابتدا واحد کالا را در محیط کامل تعریف کنید.</Alert>}
    {!lists.length && <Alert variant="warning">ابتدا یک فهرست قیمت مستقل و فعال با واحد ریال در محیط کامل تعریف کنید.</Alert>}
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="نام کالا" htmlFor="retail-name" required><Input id="retail-name" name="name" required maxLength={200} autoFocus /></FormField>
      <FormField label="کد کالا" htmlFor="retail-code" required><Input id="retail-code" name="code" defaultValue={nextCode} required maxLength={50} /></FormField>
      <FormField label="واحد کالا" htmlFor="retail-unit" required><select id="retail-unit" name="unitId" className={select} defaultValue={activeUnits.find((u) => u.name === 'عدد')?.id ?? activeUnits[0]?.id} required><option value="">انتخاب واحد</option>{activeUnits.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></FormField>
      <FormField label="بارکد (اختیاری)" htmlFor="retail-barcode"><Input id="retail-barcode" name="barcode" dir="ltr" maxLength={100} /></FormField>
      <FormField label="قیمت فروش (ریال)" htmlFor="retail-price" required><FormMoneyInput id="retail-price" name="price" /></FormField>
      <FormField label="فهرست قیمت فروش" htmlFor="retail-list" required><select id="retail-list" name="priceListId" className={select} defaultValue={lists.find((l) => l.is_default)?.id ?? lists[0]?.id} required><option value="">انتخاب فهرست</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></FormField>
      <FormField label="مالیات کالا" htmlFor="retail-tax"><select id="retail-tax" name="taxProfileId" className={select} defaultValue={taxes.find((t) => t.is_default && t.is_active)?.id ?? ''}><option value="">بدون پروفایل مالیات</option>{taxes.filter((t) => t.is_active).map((t) => <option key={t.id} value={t.id}>{t.title} — {Number(t.rate).toLocaleString('fa-IR')}٪</option>)}</select></FormField>
    </div>
    <p className="text-sm leading-7 text-[var(--text-secondary)]">این فرم کالای عادی می‌سازد. پس از ذخیره، موجودی اولیه را با رسید انبار وارد کنید. برای کالاهای سطحی، گونه‌دار یا دارای سریال از محیط کامل استفاده کنید.</p>
    <div className="flex flex-wrap items-center gap-2">
      <Button type="submit" loading={save.busy} disabled={!lists.length || !activeUnits.length}>ذخیره کالا</Button>
      {save.error && <Alert variant="danger">{save.error}</Alert>}
    </div>
  </form>;
}

export function SimpleCustomerForm({ tenantId }: { tenantId: string }) {
  const router = useRouter(); const save = useSave();
  return <form className={panel} onSubmit={(event) => {
    event.preventDefault(); const f = values(event.currentTarget);
    void save.run(async () => {
      const result = await createRetailCustomerAction(tenantId, { name: f.name, mobile: f.mobile, address: f.address });
      if (result.status === 'error') return save.setError(result.message);
      router.push(`${retailBase(tenantId)}/customers?created=1`); router.refresh();
      return true;
    });
  }}>
    {save.error && <Alert variant="danger">{save.error}</Alert>}
    <FormField label="نام مشتری" htmlFor="customer-name" required><Input id="customer-name" name="name" required maxLength={200} autoFocus /></FormField>
    <FormField label="موبایل (اختیاری)" htmlFor="customer-mobile"><Input id="customer-mobile" name="mobile" inputMode="tel" dir="ltr" maxLength={30} /></FormField>
    <FormField label="آدرس (اختیاری)" htmlFor="customer-address"><Input id="customer-address" name="address" maxLength={1000} /></FormField>
    <p className="text-sm leading-7 text-[var(--text-secondary)]">کد مشتری خودکار تعیین می‌شود. مانده اولیه این مشتری صفر است؛ برای ثبت بدهی یا بستانکاری قبلی از فرم کامل طرف حساب استفاده کنید.</p>
    <Button type="submit" loading={save.busy}>ذخیره مشتری</Button>
  </form>;
}

export function SimplePriceForm({ tenantId, product, priceLists }: { tenantId: string; product: ProductDetail; priceLists: PriceList[] }) {
  const router = useRouter(); const save = useSave(); const lists = ri(priceLists);
  const [listId, setListId] = useState(lists.find((l) => l.is_default)?.id ?? lists[0]?.id ?? '');
  const matching = product.variants[0]?.prices.filter((p) => p.price_list_id === listId && (!p.unit_id || p.unit_id === product.base_unit_id)) ?? [];
  const blocked = matching.length > 1 || matching.some((p) => p.start_date || p.end_date);
  const [done, setDone] = useState(false);
  return <form className={panel} onSubmit={(event) => {
    event.preventDefault(); const f = values(event.currentTarget); setDone(false);
    void save.run(async () => {
      const result = await updateRetailPriceAction(tenantId, product.id, { priceListId: listId, price: f.price });
      if (result.status === 'error') return save.setError(result.message);
      setDone(true); router.refresh();
    });
  }}>
    <h2 className="font-bold">تغییر قیمت فروش</h2>
    {save.error && <Alert variant="danger">{save.error}</Alert>}{done && <Alert variant="success">قیمت فروش ذخیره شد.</Alert>}
    <FormField label="فهرست قیمت" htmlFor="price-list"><select id="price-list" className={select} value={listId} onChange={(e) => { setListId(e.target.value); setDone(false); }}>{lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></FormField>
    {blocked ? <Alert variant="info">این قیمت دارای بازه زمانی یا چند ردیف است؛ آن را در محیط کامل ویرایش کنید.</Alert> :
      <FormField label={`قیمت هر ${product.base_unit_name} (ریال)`} htmlFor="sale-price" required><FormMoneyInput key={`${listId}:${matching[0]?.price ?? ''}`} id="sale-price" name="price" defaultValue={matching[0]?.price ?? ''} /></FormField>}
    <Button type="submit" loading={save.busy} disabled={blocked || !listId}>ذخیره قیمت</Button>
  </form>;
}

export function OpeningForm({ tenantId, product, warehouses, minDate, maxDate }: {
  tenantId: string; product: ProductDetail; warehouses: Warehouse[]; minDate: string; maxDate: string;
}) {
  const router = useRouter(); const save = useSave();
  const [date, setDate] = useState(todayIsoDate() >= minDate && todayIsoDate() <= maxDate ? todayIsoDate() : minDate);
  return <form className={panel} onSubmit={(event) => {
    event.preventDefault(); const f = values(event.currentTarget);
    const receiptSpecificationValues = Object.fromEntries(Object.entries(f).filter(([key]) => key.startsWith('spec:')).map(([key, value]) => [key.slice(5), value]));
    void save.run(async () => {
      const result = await createRetailOpeningAction(tenantId, { productId: product.id, warehouseId: f.warehouseId, date, quantity: f.quantity, unitCost: f.unitCost, description: f.description, receiptSpecificationValues });
      if (result.status === 'error') return save.setError(result.message);
      router.push(`${retailBase(tenantId)}/inventory/${result.data.id}`); router.refresh();
      return true;
    });
  }}>
    {save.error && <Alert variant="danger">{save.error}</Alert>}
    <p className="font-bold">{product.name} — {product.code}</p>
    <Alert variant="info">فقط موجودی موجود در شروع کار را ثبت کنید. خرید جدید باید با فاکتور خرید ثبت شود. این مرحله پیش‌نویس می‌سازد؛ پس از بررسی، رسید را قطعی کنید.</Alert>
    <FormField label="انبار" htmlFor="opening-warehouse" required><select id="opening-warehouse" name="warehouseId" className={select} defaultValue={warehouses.find((w) => w.is_default)?.id ?? warehouses[0]?.id} required><option value="">انتخاب انبار</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></FormField>
    <FormField label="تاریخ رسید" htmlFor="opening-date" required><JalaliDateInput id="opening-date" value={date} onChange={setDate} min={minDate} max={maxDate} required /></FormField>
    <FormField label={`موجودی اولیه (${product.base_unit_name})`} htmlFor="opening-quantity" required><Input id="opening-quantity" name="quantity" inputMode="decimal" required /></FormField>
    <FormField label={`بهای خرید هر ${product.base_unit_name} (ریال)`} htmlFor="opening-cost" required><FormMoneyInput id="opening-cost" name="unitCost" /></FormField>
    {(product.specification_definitions ?? []).filter((definition) => definition.scope === 'receipt').map((definition) => (
      <FormField key={definition.id} label={`${definition.label}${definition.unit ? ` (${definition.unit})` : ''}`} required={definition.required}>
        {definition.kind === 'select' ? <select name={`spec:${definition.id}`} className={select} required={definition.required}><option value="">— انتخاب —</option>{definition.options.map((option) => <option key={option} value={option}>{option}</option>)}</select>
          : definition.kind === 'boolean' ? <select name={`spec:${definition.id}`} className={select} required={definition.required}><option value="">— انتخاب —</option><option value="true">بله</option><option value="false">خیر</option></select>
            : <Input name={`spec:${definition.id}`} type={definition.kind === 'number' ? 'number' : definition.kind === 'date' ? 'date' : 'text'} required={definition.required} />}
      </FormField>
    ))}
    <FormField label="توضیحات" htmlFor="opening-description"><Input id="opening-description" name="description" maxLength={1000} /></FormField>
    <Button type="submit" loading={save.busy} disabled={!warehouses.length || !date}>ثبت پیش‌نویس موجودی اولیه</Button>
    <Link href={`${retailBase(tenantId)}/inventory`} className="ms-4 text-sm underline">فهرست رسیدها</Link>
  </form>;
}

export function FinalizeOpeningButton({ tenantId, transactionId }: { tenantId: string; transactionId: string }) {
  const router = useRouter(); const save = useSave();
  return <div className="space-y-3">{save.error && <Alert variant="danger">{save.error}</Alert>}
    <p className="text-sm leading-7">با قطعی‌سازی، موجودی و سند حسابداری از مسیر رسمی انبار ثبت می‌شوند. اگر خطایی رخ داد، همین رسید را دوباره بررسی کنید.</p>
    <Button type="button" loading={save.busy} onClick={() => void save.run(async () => {
      const result = await finalizeRetailOpeningAction(tenantId, transactionId);
      if (result.status === 'error') return save.setError(result.message);
      router.refresh();
      return true;
    })}>قطعی‌سازی رسید و ثبت موجودی</Button>
  </div>;
}
