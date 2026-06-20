'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, AlertCircle, Info, CheckCircle2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { updateChequeSettingsAction } from '@/features/accounting/actions';
import type { ChequeSettings } from '@/features/accounting/api';
import type { LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  initialSettings: ChequeSettings;
  accounts: LedgerAccount[];
};

export function ChequeSettingsClient({ tenantId, initialSettings, accounts }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<ChequeSettings>(initialSettings);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  // فقط دارایی برای دریافتنی، بدهی برای پرداختنی
  const assetAccounts = accounts.filter((a) => a.account_type === 'asset');
  const liabilityAccounts = accounts.filter((a) => a.account_type === 'liability');

  const handleSubmit = () => {
    setError(null);
    setSuccess(false);
    startTransition(async () => {
      const r = await updateChequeSettingsAction(tenantId, form);
      if (r.status === 'error') { setError(r.message); return; }
      setSuccess(true);
      router.refresh();
    });
  };

  const update = <K extends keyof ChequeSettings>(key: K, value: ChequeSettings[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تنظیمات چک
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            حساب‌های پیش‌فرض برای ثبت خودکار سند ژورنال در عملیات چک
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/treasury/cheques`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      <Alert variant="info">
        <div className="flex items-start gap-2 text-xs">
          <Info size={14} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>این حساب‌ها برای ثبت خودکار سند ژورنال در عملیات چک استفاده می‌شوند:</p>
            <ul className="list-disc list-inside space-y-0.5 pr-2">
              <li>اسناد دریافتنی: ثبت چک‌های دریافتی از مشتری</li>
              <li>اسناد در جریان وصول: زمانی که چک نزد بانک گذاشته می‌شود</li>
              <li>اسناد پرداختنی: ثبت چک‌های صادره</li>
            </ul>
          </div>
        </div>
      </Alert>

      <Card>
        <CardContent className="p-4 space-y-4">
          <SettingRow
            label="اسناد دریافتنی"
            description="حساب دارایی برای چک‌های دریافتی از مشتری (در دست)"
            recommended="کد ۱۱۳ یا مشابه — معمولاً «اسناد دریافتنی تجاری»"
            value={form.notes_receivable_account_id || ''}
            onChange={(v) => update('notes_receivable_account_id', v || null)}
            accounts={assetAccounts}
            disabled={pending}
          />
          <SettingRow
            label="اسناد در جریان وصول"
            description="حساب دارایی برای چک‌های واگذار شده به بانک"
            recommended="کد ۱۱۴ یا مشابه — معمولاً «اسناد در جریان وصول»"
            value={form.notes_in_collection_account_id || ''}
            onChange={(v) => update('notes_in_collection_account_id', v || null)}
            accounts={assetAccounts}
            disabled={pending}
          />
          <SettingRow
            label="اسناد پرداختنی"
            description="حساب بدهی برای چک‌های صادر شده توسط شما"
            recommended="کد ۲۱۳ یا مشابه — معمولاً «اسناد پرداختنی تجاری»"
            value={form.notes_payable_account_id || ''}
            onChange={(v) => update('notes_payable_account_id', v || null)}
            accounts={liabilityAccounts}
            disabled={pending}
          />
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} />
            تنظیمات با موفقیت ذخیره شد
          </div>
        </Alert>
      )}

      <div className="flex items-center justify-end gap-2 sticky bottom-4">
        <Button
          variant="primary" onClick={handleSubmit} loading={pending}
          iconStart={<Save size={14} />}
        >
          ذخیره تنظیمات
        </Button>
      </div>
    </div>
  );
}

function SettingRow({
  label, description, recommended, value, onChange, accounts, disabled,
}: {
  label: string;
  description: string;
  recommended: string;
  value: string;
  onChange: (v: string) => void;
  accounts: LedgerAccount[];
  disabled: boolean;
}) {
  return (
    <div className="space-y-2">
      <div>
        <label className="block text-sm font-semibold">{label}</label>
        <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{description}</p>
      </div>
      <select
        value={value} onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
      >
        <option value="">— انتخاب نشده —</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
        ))}
      </select>
      <p className="text-xs text-[var(--text-tertiary)] flex items-center gap-1">
        <AlertCircle size={11} />
        {recommended}
      </p>
    </div>
  );
}
