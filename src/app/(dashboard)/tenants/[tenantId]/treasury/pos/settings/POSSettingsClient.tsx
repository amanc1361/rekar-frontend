'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Save, Info, FileText } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { updateSettingsAction } from '@/features/pos/actions';
import type { POSSettings } from '@/features/pos/api';
import type { LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  initialSettings: POSSettings;
  accounts: LedgerAccount[];
};

export function POSSettingsClient({ tenantId, initialSettings, accounts }: Props) {
  const router = useRouter();
  const [settings, setSettings] = useState<POSSettings>(initialSettings);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSave = () => {
    setError(null); setSuccessMsg(null);
    startTransition(async () => {
      const r = await updateSettingsAction(tenantId, settings);
      if (r.status === 'error') { setError(r.message); return; }
      setSuccessMsg('تنظیمات با موفقیت ذخیره شد');
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تنظیمات POS
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            حساب‌های پیش‌فرض برای سند خودکار تراکنش‌های POS
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/treasury/pos`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      <Alert variant="info">
        <div className="flex items-start gap-2 text-xs">
          <Info size={13} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">حساب‌های لازم برای ثبت اسناد POS:</p>
            <ul className="mt-1 ms-4 list-disc space-y-0.5">
              <li><strong>طلب از POS:</strong> هنگام ثبت هر تراکنش، بدهکار می‌شود (دارایی)</li>
              <li><strong>درآمد فروش POS:</strong> هنگام ثبت هر تراکنش، بستانکار می‌شود (درآمد)</li>
              <li><strong>کارمزد POS:</strong> هنگام تسویه، بدهکار می‌شود (هزینه)</li>
            </ul>
          </div>
        </div>
      </Alert>

      <Card>
        <CardContent className="p-4 space-y-4">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <FileText size={14} />
            حساب‌های پیش‌فرض
          </h3>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حساب طلب از POS <span className="text-[var(--text-tertiary)]">(دارایی جاری)</span>
            </label>
            <select
              value={settings.receivable_account_id || ''}
              onChange={(e) => setSettings({
                ...settings, receivable_account_id: e.target.value || null,
              })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— انتخاب حساب —</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
              ))}
            </select>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              می‌توانید per device هم در پروفایل هر دستگاه override کنید
            </p>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حساب درآمد فروش POS <span className="text-[var(--text-tertiary)]">(درآمد)</span>
            </label>
            <select
              value={settings.revenue_account_id || ''}
              onChange={(e) => setSettings({
                ...settings, revenue_account_id: e.target.value || null,
              })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— انتخاب حساب —</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حساب کارمزد POS <span className="text-[var(--text-tertiary)]">(هزینه)</span>
            </label>
            <select
              value={settings.fee_account_id || ''}
              onChange={(e) => setSettings({
                ...settings, fee_account_id: e.target.value || null,
              })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— انتخاب حساب —</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
              ))}
            </select>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              کارمزد بانک از این حساب در زمان تسویه شارژ می‌شود
            </p>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}
      {successMsg && <Alert variant="success">{successMsg}</Alert>}

      <div className="flex items-center justify-end">
        <Button
          variant="primary" onClick={handleSave} loading={pending}
          iconStart={<Save size={14} />}
        >
          ذخیره تنظیمات
        </Button>
      </div>
    </div>
  );
}
