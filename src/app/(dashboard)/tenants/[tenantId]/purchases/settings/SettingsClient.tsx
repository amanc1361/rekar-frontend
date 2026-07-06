'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Info } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { updatePurchasesSettingsAction } from '@/features/purchases/actions';
import type { PurchasesSettings, LedgerAccount, Warehouse } from '@/types/api';

type Props = {
  tenantId: string;
  initialSettings: PurchasesSettings;
  accounts: LedgerAccount[];
  warehouses: Warehouse[];
};

export function SettingsClient({ tenantId, initialSettings, accounts, warehouses }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [whId, setWhId] = useState(initialSettings.default_warehouse_id ?? '');
  const [pay, setPay] = useState(initialSettings.default_payable_account_id ?? '');
  const [pur, setPur] = useState(initialSettings.default_purchase_account_id ?? '');
  const [tax, setTax] = useState(initialSettings.default_tax_account_id ?? '');
  const [cash, setCash] = useState(initialSettings.default_cash_account_id ?? '');
  const [taxRate, setTaxRate] = useState(initialSettings.default_tax_rate ?? '9.00');
  const [requireCode, setRequireCode] = useState(initialSettings.require_supplier_code);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setSuccess(null);
    startTransition(async () => {
      const result = await updatePurchasesSettingsAction(tenantId, {
        default_warehouse_id: whId || undefined,
        default_payable_account_id: pay || undefined,
        default_purchase_account_id: pur || undefined,
        default_tax_account_id: tax || undefined,
        default_cash_account_id: cash || undefined,
        default_tax_rate: taxRate || undefined,
        require_supplier_code: requireCode,
      });
      if (result.status === 'success') {
        setSuccess('با موفقیت ذخیره شد');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Alert variant="info">
        <div className="flex items-start gap-2">
          <Info size={14} className="mt-0.5 shrink-0" />
          <div className="text-xs space-y-1">
            <p><strong>اتصال خودکار:</strong> فاکتور خرید پس از تأیید دائم، خودکار <strong>رسید انبار</strong> + سند حسابداری می‌سازد.</p>
            <p><strong>بهای تمام شده:</strong> قیمت خرید مستقیماً به‌عنوان بهای موجودی به انبار اعمال می‌شود.</p>
            <p><strong>تأمین حساب‌ها:</strong> اگر روی تامین‌کننده حساب اختصاصی نباشد، از تنظیمات پیش‌فرض استفاده می‌شود.</p>
          </div>
        </div>
      </Alert>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">تنظیمات عمومی</h2>

          <FormField label="انبار پیش‌فرض" htmlFor="s_wh">
            <select id="s_wh" value={whId} onChange={(e) => setWhId(e.target.value)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="">— انتخاب کنید —</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
            </select>
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">انبار پیش‌فرض برای ورودی کالا از فاکتور خرید</p>
          </FormField>

          <FormField label="نرخ مالیات پیش‌فرض (٪)" htmlFor="s_tax">
            <Input id="s_tax" type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} dir="ltr" />
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">معمولاً ۹٪ — مقدار پیش‌فرض ردیف‌های فاکتور</p>
          </FormField>

          <div className="flex items-start justify-between p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
            <div className="flex-1">
              <span className="text-sm font-medium text-[var(--text-primary)]">الزامی بودن کد برای تامین‌کننده</span>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                اگر روشن باشد، هنگام افزودن تامین‌کننده باید کد دستی وارد شود
              </p>
            </div>
            <input type="checkbox" checked={requireCode} onChange={(e) => setRequireCode(e.target.checked)} className="w-4 h-4 mt-1 ms-3" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">حساب‌های پیش‌فرض</h2>

          <AccountSelect label="حساب‌های پرداختنی (A/P)" value={pay} onChange={setPay} accounts={accounts} hint="بستانکار در ثبت فاکتور خرید (الزامی)" />
          <AccountSelect label="حساب خرید" value={pur} onChange={setPur} accounts={accounts} hint="بدهکار در ثبت فاکتور خرید (الزامی)" />
          <AccountSelect label="مالیات بر خرید" value={tax} onChange={setTax} accounts={accounts} hint="بدهکار برای مبلغ مالیات (اختیاری)" />
          <AccountSelect label="صندوق / بانک پیش‌فرض" value={cash} onChange={setCash} accounts={accounts} hint="استفاده در پرداخت‌های نقدی به تامین‌کننده" />
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>بازگشت</Button>
        <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>ذخیره تنظیمات</Button>
      </div>
    </form>
  );
}

function AccountSelect({
  label, value, onChange, accounts, hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  accounts: LedgerAccount[];
  hint?: string;
}) {
  return (
    <FormField label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
      >
        <option value="">— انتخاب کنید —</option>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
      </select>
      {hint && <p className="mt-1 text-xs text-[var(--text-tertiary)]">{hint}</p>}
    </FormField>
  );
}
