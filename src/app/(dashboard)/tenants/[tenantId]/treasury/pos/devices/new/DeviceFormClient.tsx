'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, X, Info } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { createDeviceAction, updateDeviceAction } from '@/features/pos/actions';
import type { POSDevice, CreateDeviceRequest } from '@/features/pos/api';
import type {LedgerAccount } from '@/types/api';
import type { CashAccountOption } from '@/features/treasury/actions';

type Props = {
  tenantId: string;
  mode: 'create' | 'edit';
  initialDevice?: POSDevice;
  bankAccounts: CashAccountOption[];
  ledgerAccounts: LedgerAccount[];
};

export function DeviceFormClient({
  tenantId, mode, initialDevice, bankAccounts, ledgerAccounts,
}: Props) {
  const router = useRouter();
  const [form, setForm] = useState<CreateDeviceRequest>(() => {
    if (mode === 'edit' && initialDevice) {
      return {
        name: initialDevice.name,
        terminal_id: initialDevice.terminal_id,
        merchant_id: initialDevice.merchant_id,
        bank_name: initialDevice.bank_name,
        bank_account_id: initialDevice.bank_account_id,
        receivable_account_id: initialDevice.receivable_account_id,
        is_active: initialDevice.is_active,
        notes: initialDevice.notes,
      };
    }
    return {
      name: '',
      terminal_id: '',
      merchant_id: '',
      bank_name: '',
      bank_account_id: bankAccounts[0]?.id || '',
      receivable_account_id: null,
      is_active: true,
      notes: '',
    };
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!form.name.trim()) {
      setError('نام دستگاه الزامی است'); return;
    }
    if (!form.bank_account_id) {
      setError('انتخاب حساب بانکی الزامی است'); return;
    }
    setError(null);
    startTransition(async () => {
      const r = mode === 'create'
        ? await createDeviceAction(tenantId, form)
        : await updateDeviceAction(tenantId, initialDevice!.id, form);
      if (r.status === 'error') { setError(r.message); return; }
      router.push(`/tenants/${tenantId}/treasury/pos/devices`);
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          {mode === 'create' ? 'دستگاه POS جدید' : 'ویرایش دستگاه POS'}
        </h1>
        <Link href={`/tenants/${tenantId}/treasury/pos/devices`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* Basic Info */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">اطلاعات دستگاه</h3>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              نام دستگاه <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              type="text" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              disabled={pending}
              placeholder="مثلاً: POS فروشگاه اصلی"
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                شناسه دستگاه (Terminal ID)
              </label>
              <input
                type="text" value={form.terminal_id}
                onChange={(e) => setForm({ ...form, terminal_id: e.target.value })}
                disabled={pending} dir="ltr"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                شناسه پذیرنده (Merchant ID)
              </label>
              <input
                type="text" value={form.merchant_id}
                onChange={(e) => setForm({ ...form, merchant_id: e.target.value })}
                disabled={pending} dir="ltr"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">بانک صادرکننده</label>
            <input
              type="text" value={form.bank_name}
              onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
              disabled={pending}
              placeholder="مثلاً: بانک ملت، پارسیان، ..."
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Accounts */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">حساب‌های مرتبط</h3>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حساب بانکی مقصد تسویه <span className="text-[var(--danger)]">*</span>
            </label>
            <select
              value={form.bank_account_id}
              onChange={(e) => setForm({ ...form, bank_account_id: e.target.value })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— انتخاب حساب —</option>
              {bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bank_name} - {b.account_number}
                </option>
              ))}
            </select>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              حسابی که بانک تراکنش‌های این دستگاه را به آن واریز می‌کند
            </p>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حساب «طلب از POS» (اختیاری)
            </label>
            <select
              value={form.receivable_account_id || ''}
              onChange={(e) => setForm({ ...form, receivable_account_id: e.target.value || null })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— از تنظیمات پیش‌فرض استفاده شود —</option>
              {ledgerAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} - {a.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              اگر خالی بگذارید، حساب پیش‌فرض از تنظیمات POS استفاده می‌شود
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Status */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox" checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              disabled={pending}
              className="w-4 h-4"
            />
            دستگاه فعال است
          </label>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              disabled={pending} rows={2}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <Alert variant="info">
        <div className="flex items-start gap-2 text-xs">
          <Info size={13} className="shrink-0 mt-0.5" />
          <p>
            با ایجاد این دستگاه، یک «تفصیلی شناور» متناظر خودکار ساخته می‌شود تا بتوانید گزارش‌های
            تفکیکی per device بگیرید.
          </p>
        </div>
      </Alert>

      <div className="flex items-center justify-end gap-2">
        <Link href={`/tenants/${tenantId}/treasury/pos/devices`}>
          <Button variant="ghost" iconStart={<X size={14} />}>انصراف</Button>
        </Link>
        <Button
          variant="primary" onClick={handleSubmit} loading={pending}
          iconStart={<Save size={14} />}
        >
          {mode === 'create' ? 'ساخت دستگاه' : 'ذخیره تغییرات'}
        </Button>
      </div>
    </div>
  );
}
