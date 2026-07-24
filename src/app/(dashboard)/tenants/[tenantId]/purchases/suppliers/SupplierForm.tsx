'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2 } from 'lucide-react';
import {
  Alert, Button, FormField, Input, Select, Textarea,
} from '@/components/ui';
import { FormSection, StickyFormActions } from '@/components/layout';
import {
  createSupplierAction, updateSupplierAction, deleteSupplierAction,
} from '@/features/purchases/actions';
import type { Supplier, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  supplier?: Supplier;
  accounts: LedgerAccount[];
};

export function SupplierForm({ tenantId, mode, supplier, accounts }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [code, setCode] = useState(supplier?.code ?? '');
  const [name, setName] = useState(supplier?.name ?? '');
  const [supplierType, setSupplierType] = useState<'person' | 'company'>(supplier?.supplier_type ?? 'person');
  const [phone, setPhone] = useState(supplier?.phone ?? '');
  const [email, setEmail] = useState(supplier?.email ?? '');
  const [address, setAddress] = useState(supplier?.address ?? '');
  const [city, setCity] = useState(supplier?.city ?? '');
  const [postalCode, setPostalCode] = useState(supplier?.postal_code ?? '');
  const [nationalID, setNationalID] = useState(supplier?.national_id ?? '');
  const [taxID, setTaxID] = useState(supplier?.tax_id ?? '');
  const [economicCode, setEconomicCode] = useState(supplier?.economic_code ?? '');
  const [paymentTermsDays, setPaymentTermsDays] = useState(String(supplier?.payment_terms_days ?? 0));
  const [payableAccountId, setPayableAccountId] = useState(supplier?.payable_account_id ?? '');
  const [isActive, setIsActive] = useState(supplier?.is_active ?? true);
  const [notes, setNotes] = useState(supplier?.notes ?? '');

  const payableAccounts = accounts.filter(a => a.account_type === 'liability');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name.trim()) {
      setError('نام الزامی است');
      return;
    }

    startTransition(async () => {
      if (mode === 'create') {
        const result = await createSupplierAction(tenantId, {
          code: code.trim() || undefined,
          name: name.trim(),
          supplier_type: supplierType,
          phone, email, address, postal_code: postalCode, city,
          national_id: nationalID, tax_id: taxID, economic_code: economicCode,
          payment_terms_days: Number(paymentTermsDays) || 0,
          payable_account_id: payableAccountId || null,
          notes,
        });
        if (result.status === 'success') {
          router.push(`/tenants/${tenantId}/purchases/suppliers/${result.data.id}`);
        } else {
          setError(result.message ?? 'خطا');
        }
      } else {
        const result = await updateSupplierAction(tenantId, supplier!.id, {
          name: name.trim(),
          supplier_type: supplierType,
          phone, email, address, postal_code: postalCode, city,
          national_id: nationalID, tax_id: taxID, economic_code: economicCode,
          payment_terms_days: Number(paymentTermsDays) || 0,
          payable_account_id: payableAccountId || null,
          is_active: isActive,
          notes,
        });
        if (result.status === 'success') {
          setSuccess('ذخیره شد');
          router.refresh();
        } else {
          setError(result.message ?? 'خطا');
        }
      }
    });
  };

  const handleDelete = async () => {
    if (!await confirmAction('این تامین‌کننده حذف شود؟')) return;
    startTransition(async () => {
      const result = await deleteSupplierAction(tenantId, supplier!.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/purchases/suppliers`);
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-3xl">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <FormSection
        title="اطلاعات کلی"
        description="مشخصات پایه و شرایط پرداخت تأمین‌کننده را ثبت کنید."
      >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="کد" htmlFor="s_code">
              <Input id="s_code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="خودکار اگر خالی بماند" disabled={mode === 'edit'} dir="ltr" />
            </FormField>
            <FormField label="نام" required htmlFor="s_name">
              <Input id="s_name" value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
                id="s_type"
                label="نوع"
                value={supplierType}
                onChange={(e) => setSupplierType(e.target.value as 'person' | 'company')}
              >
                <option value="person">حقیقی</option>
                <option value="company">حقوقی</option>
              </Select>
            <FormField label="مهلت پرداخت (روز)" htmlFor="s_terms">
              <Input id="s_terms" type="number" min="0" value={paymentTermsDays} onChange={(e) => setPaymentTermsDays(e.target.value)} dir="ltr" />
            </FormField>
          </div>
      </FormSection>

      <FormSection title="اطلاعات تماس">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="تلفن" htmlFor="s_phone">
              <Input id="s_phone" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="ایمیل" htmlFor="s_email">
              <Input id="s_email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
            </FormField>
          </div>

          <FormField label="آدرس" htmlFor="s_addr">
            <Input id="s_addr" value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="شهر" htmlFor="s_city">
              <Input id="s_city" value={city} onChange={(e) => setCity(e.target.value)} />
            </FormField>
            <FormField label="کد پستی" htmlFor="s_pc">
              <Input id="s_pc" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} dir="ltr" />
            </FormField>
          </div>
      </FormSection>

      <FormSection
        title="اطلاعات مالیاتی"
        description="شناسه‌های قانونی را با ارقام لاتین وارد کنید."
      >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="کد ملی" htmlFor="s_nid">
              <Input id="s_nid" value={nationalID} onChange={(e) => setNationalID(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="شناسه ملی" htmlFor="s_tid">
              <Input id="s_tid" value={taxID} onChange={(e) => setTaxID(e.target.value)} dir="ltr" />
            </FormField>
            <FormField label="کد اقتصادی" htmlFor="s_ec">
              <Input id="s_ec" value={economicCode} onChange={(e) => setEconomicCode(e.target.value)} dir="ltr" />
            </FormField>
          </div>
      </FormSection>

      <FormSection
        title="حسابداری"
        description="در صورت نیاز، حساب پرداختنی اختصاصی انتخاب کنید."
      >
          <Select
              id="s_pa"
              label="حساب پرداختنی اختصاصی"
              value={payableAccountId ?? ''}
              onChange={(e) => setPayableAccountId(e.target.value)}
              hint="اگر خالی باشد، حساب پیش‌فرض از تنظیمات خرید استفاده می‌شود"
            >
              <option value="">(پیش‌فرض از تنظیمات)</option>
              {payableAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
              ))}
            </Select>
      </FormSection>

      {mode === 'edit' && (
        <FormSection title="وضعیت و یادداشت">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--bg-secondary)] p-3 text-sm text-[var(--text-primary)]">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              فعال
            </label>
            <Textarea
                id="s_notes"
                label="یادداشت"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
        </FormSection>
      )}

      <StickyFormActions
        pending={pending}
        primaryLabel="ذخیره"
        pendingLabel="در حال ذخیره..."
        primaryIcon={<Save size={14} />}
        leadingAction={mode === 'edit' ? (
            <Button type="button" variant="ghost" onClick={handleDelete} disabled={pending} iconStart={<Trash2 size={14} />}>
              حذف
            </Button>
        ) : undefined}
      />
    </form>
  );
}
