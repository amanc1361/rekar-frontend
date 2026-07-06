'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2, Lock, Tags } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn, toEn, toFa } from '@/lib/utils';
import {
  createCustomerAction, updateCustomerAction, deleteCustomerAction,
} from '@/features/sales/actions';
import {
  listPriceListsAction, setCustomerPriceListAction,
} from '@/features/pricing/actions';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import type { Customer, LedgerAccount } from '@/types/api';
import type { PriceList } from '@/features/pricing/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  customer?: Customer;
  accounts: LedgerAccount[];
};

export function CustomerForm({ tenantId, mode, customer, accounts }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [code, setCode] = useState(customer?.code ?? '');
  const [name, setName] = useState(customer?.name ?? '');
  const [customerType, setCustomerType] = useState<'person' | 'company'>(customer?.customer_type ?? 'person');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [email, setEmail] = useState(customer?.email ?? '');
  const [address, setAddress] = useState(customer?.address ?? '');
  const [postalCode, setPostalCode] = useState(customer?.postal_code ?? '');
  const [city, setCity] = useState(customer?.city ?? '');
  const [nationalID, setNationalID] = useState(customer?.national_id ?? '');
  const [taxID, setTaxID] = useState(customer?.tax_id ?? '');
  const [economicCode, setEconomicCode] = useState(customer?.economic_code ?? '');
  const [creditLimit, setCreditLimit] = useState(customer?.credit_limit ?? '0');
  const [paymentTermsDays, setPaymentTermsDays] = useState(String(customer?.payment_terms_days ?? 0));
  const [receivableAccountId, setReceivableAccountId] = useState(customer?.receivable_account_id ?? '');
  const [isActive, setIsActive] = useState(customer?.is_active ?? true);
  const [notes, setNotes] = useState(customer?.notes ?? '');

  // Price list
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [priceListId, setPriceListId] = useState<string>(
    (customer as any)?.price_list_id ?? ''
  );

  // بارگذاری price lists
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = await listPriceListsAction(tenantId, true);  // فقط فعال‌ها
      if (cancelled) return;
      if (r.status === 'success') setPriceLists(r.data);
    })();
    return () => { cancelled = true; };
  }, [tenantId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name.trim() || (mode === 'create' && !code.trim())) {
      setError('کد و نام الزامی هستند');
      return;
    }

    startTransition(async () => {
      if (mode === 'create') {
        const result = await createCustomerAction(tenantId, {
          code: code.trim(), name: name.trim(),
          customer_type: customerType,
          phone, email, address, postal_code: postalCode, city,
          national_id: nationalID, tax_id: taxID, economic_code: economicCode,
          credit_limit: creditLimit,
          payment_terms_days: Number(paymentTermsDays),
          receivable_account_id: receivableAccountId || null,
          notes,
        });
        if (result.status === 'success') {
          // اگر price list انتخاب شده بود، attach کن
          if (priceListId) {
            await setCustomerPriceListAction(tenantId, result.data.id, priceListId);
          }
          router.push(`/tenants/${tenantId}/sales/customers/${result.data.id}`);
        } else {
          setError(result.message ?? 'خطا');
        }
      } else {
        const result = await updateCustomerAction(tenantId, customer!.id, {
          name: name.trim(), customer_type: customerType,
          phone, email, address, postal_code: postalCode, city,
          national_id: nationalID, tax_id: taxID, economic_code: economicCode,
          credit_limit: creditLimit,
          payment_terms_days: Number(paymentTermsDays),
          receivable_account_id: receivableAccountId || null,
          is_active: isActive, notes,
        });
        if (result.status === 'success') {
          // به‌روزرسانی price list
          await setCustomerPriceListAction(tenantId, customer!.id, priceListId || null);
          setSuccess('با موفقیت به‌روزرسانی شد');
          router.refresh();
        } else {
          setError(result.message ?? 'خطا');
        }
      }
    });
  };

  const handleDelete = async () => {
    if (!customer) return;
    if (!await confirmAction(`مشتری "${customer.name}" حذف خواهد شد. مطمئن هستید؟`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteCustomerAction(tenantId, customer.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/sales/customers`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">اطلاعات اصلی</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="کد مشتری" required htmlFor="c_code">
              <Input id="c_code" value={code} onChange={(e) => setCode(e.target.value)} disabled={mode === 'edit'} required />
              {mode === 'edit' && <p className="mt-1 text-xs text-[var(--text-tertiary)]"><Lock size={10} className="inline me-1" />کد قابل تغییر نیست</p>}
            </FormField>
            <FormField label="نام / عنوان" required htmlFor="c_name">
              <Input id="c_name" value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
          </div>
          <FormField label="نوع مشتری" htmlFor="c_type">
            <select id="c_type" value={customerType} onChange={(e) => setCustomerType(e.target.value as any)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="person">حقیقی</option>
              <option value="company">حقوقی</option>
            </select>
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">اطلاعات تماس</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تلفن" htmlFor="c_phone">
              <Input id="c_phone" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="ایمیل" htmlFor="c_email">
              <Input id="c_email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
            </FormField>
          </div>
          <FormField label="آدرس" htmlFor="c_addr">
            <Input id="c_addr" value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="شهر" htmlFor="c_city">
              <Input id="c_city" value={city} onChange={(e) => setCity(e.target.value)} />
            </FormField>
            <FormField label="کد پستی" htmlFor="c_zip">
              <Input id="c_zip" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} dir="ltr" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">شناسایی مالیاتی</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label={customerType === 'company' ? 'شناسه ملی شرکت' : 'کد ملی'} htmlFor="c_nid">
              <Input id="c_nid" value={nationalID} onChange={(e) => setNationalID(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="شناسه مالیاتی" htmlFor="c_tax">
              <Input id="c_tax" value={taxID} onChange={(e) => setTaxID(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="کد اقتصادی" htmlFor="c_eco">
              <Input id="c_eco" value={economicCode} onChange={(e) => setEconomicCode(e.target.value)} dir="ltr" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">اعتبار و حسابداری</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="سقف اعتبار (ریال)" htmlFor="c_credit">
              <MoneyInput value={creditLimit} onChange={setCreditLimit} />
            </FormField>
            <FormField label="مهلت پرداخت (روز)" htmlFor="c_terms">
              <Input id="c_terms" value={toFa(paymentTermsDays)} onChange={(e) => setPaymentTermsDays(toEn(e.target.value))} dir="ltr" />
            </FormField>
          </div>
          <FormField label="حساب دریافتنی اختصاصی" htmlFor="c_acc">
            <select id="c_acc" value={receivableAccountId ?? ''} onChange={(e) => setReceivableAccountId(e.target.value)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="">— استفاده از پیش‌فرض —</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">اگر خالی بگذارید، از حساب پیش‌فرض تنظیمات فروش استفاده می‌شود</p>
          </FormField>

          <FormField label="لیست قیمت" htmlFor="c_pricelist">
            <select id="c_pricelist" value={priceListId} onChange={(e) => setPriceListId(e.target.value)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="">— لیست پیش‌فرض/قیمت محصول —</option>
              {priceLists.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}{p.is_default ? ' (پیش‌فرض)' : ''}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">
              <Tags size={10} className="inline me-1" />
              قیمت محصولات از این لیست محاسبه می‌شود. برای مدیریت لیست‌ها به{' '}
              <a href={`/tenants/${tenantId}/sales/pricing/lists`} className="text-[var(--accent,#3b82f6)] hover:underline">
                قیمت‌گذاری
              </a>
              {' '}بروید
            </p>
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">یادداشت</h2>
          <FormField label="" htmlFor="c_notes">
            <Input id="c_notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="یادداشت داخلی..." />
          </FormField>
        </CardContent>
      </Card>

      {mode === 'edit' && (
        <div className="flex items-center justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
          <div>
            <span className="text-sm font-medium text-[var(--text-primary)]">مشتری فعال</span>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">مشتریان غیرفعال در جستجوها نمایش داده نمی‌شوند</p>
          </div>
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="w-4 h-4" />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-4 border-t border-[var(--border-primary)]">
        {mode === 'edit' && (
          <Button type="button" variant="ghost" iconStart={<Trash2 size={14} />} onClick={handleDelete} disabled={pending}>
            حذف
          </Button>
        )}
        <div className="flex items-center gap-2 ms-auto">
          <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>بازگشت</Button>
          <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
            {mode === 'create' ? 'ساخت مشتری' : 'ذخیره تغییرات'}
          </Button>
        </div>
      </div>
    </form>
  );
}
