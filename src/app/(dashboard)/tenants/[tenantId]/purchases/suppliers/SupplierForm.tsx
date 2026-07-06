'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2 } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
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

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-2">اطلاعات کلی</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="کد" htmlFor="s_code">
              <Input id="s_code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="خودکار اگر خالی بماند" disabled={mode === 'edit'} dir="ltr" />
            </FormField>
            <FormField label="نام" required htmlFor="s_name">
              <Input id="s_name" value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="نوع" htmlFor="s_type">
              <select
                id="s_type"
                value={supplierType}
                onChange={(e) => setSupplierType(e.target.value as any)}
                className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
              >
                <option value="person">حقیقی</option>
                <option value="company">حقوقی</option>
              </select>
            </FormField>
            <FormField label="مهلت پرداخت (روز)" htmlFor="s_terms">
              <Input id="s_terms" type="number" min="0" value={paymentTermsDays} onChange={(e) => setPaymentTermsDays(e.target.value)} dir="ltr" />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-2">اطلاعات تماس</h2>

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
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-2">اطلاعات مالیاتی</h2>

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
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-2">حسابداری</h2>
          <FormField label="حساب پرداختنی اختصاصی" htmlFor="s_pa">
            <select
              id="s_pa"
              value={payableAccountId ?? ''}
              onChange={(e) => setPayableAccountId(e.target.value)}
              className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="">(پیش‌فرض از تنظیمات)</option>
              {payableAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
              ))}
            </select>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">اگر خالی باشد، حساب پیش‌فرض از تنظیمات خرید استفاده می‌شود</p>
          </FormField>
        </CardContent>
      </Card>

      {mode === 'edit' && (
        <Card>
          <CardContent className="p-5">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              فعال
            </label>
            <FormField label="یادداشت" htmlFor="s_notes">
              <textarea
                id="s_notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
            </FormField>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <div>
          {mode === 'edit' && (
            <Button type="button" variant="ghost" onClick={handleDelete} disabled={pending} iconStart={<Trash2 size={14} />}>
              حذف
            </Button>
          )}
        </div>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
          ذخیره
        </Button>
      </div>
    </form>
  );
}
