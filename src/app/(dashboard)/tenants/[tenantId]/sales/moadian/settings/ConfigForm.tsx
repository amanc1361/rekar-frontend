'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import { Button, Input, Alert, Badge } from '@/components/ui';
import { saveMoadianConfigAction } from '@/features/moadian/actions';
import type { MoadianConfig } from '@/types/api';

type Props = { tenantId: string; initial: MoadianConfig };

export function ConfigForm({ tenantId, initial }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [economicCode, setEconomicCode] = useState(initial.economic_code);
  const [taxpayerId, setTaxpayerId] = useState(initial.taxpayer_id);
  const [memoryId, setMemoryId] = useState(initial.memory_id);
  const [clientId, setClientId] = useState(initial.client_id);
  const [privateKey, setPrivateKey] = useState('');
  const [orgPublicKey, setOrgPublicKey] = useState('');
  const [orgKeyId, setOrgKeyId] = useState(initial.org_key_id ?? '');
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>(initial.environment);
  const [baseURL, setBaseURL] = useState(initial.base_url);
  const [isActive, setIsActive] = useState(initial.is_active);

  function onSave() {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await saveMoadianConfigAction(tenantId, {
        economic_code: economicCode,
        taxpayer_id: taxpayerId,
        memory_id: memoryId,
        client_id: clientId,
        private_key_pem: privateKey,
        org_public_key_pem: orgPublicKey,
        org_key_id: orgKeyId,
        environment,
        base_url: baseURL,
        is_active: isActive,
      });
      if (result.status === 'error') setError(result.message);
      else {
        setSuccess('تنظیمات با موفقیت ذخیره شد');
        setPrivateKey(''); // پاک کردن فیلد کلید پس از ارسال
        setOrgPublicKey('');
      }
    });
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <div className="flex items-center gap-3 p-4 rounded-lg bg-[var(--bg-secondary)]">
        {initial.is_active ? (
          <>
            <CheckCircle2 size={20} className="text-[var(--brand-success)]" />
            <div>
              <p className="font-medium">سرویس فعال است</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                صورتحساب‌ها قابل ارسال به سامانه هستند
              </p>
            </div>
          </>
        ) : (
          <>
            <AlertCircle size={20} className="text-[var(--brand-warning)]" />
            <div>
              <p className="font-medium">سرویس غیرفعال است</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                ابتدا اطلاعات را وارد کرده و گزینه «فعال‌سازی» را بزنید
              </p>
            </div>
          </>
        )}
        <div className="mr-auto">
          <Badge variant={environment === 'production' ? 'danger' : 'info'} size="sm">
            {environment === 'production' ? 'محیط واقعی' : 'محیط آزمایش'}
          </Badge>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3">اطلاعات شناسایی</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">شناسه مالیاتی (TIN)</label>
            <Input value={taxpayerId} onChange={(e) => setTaxpayerId(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">شناسه حافظه مالیاتی</label>
            <Input value={memoryId} onChange={(e) => setMemoryId(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">کد اقتصادی</label>
            <Input value={economicCode} onChange={(e) => setEconomicCode(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">شناسه کلاینت (client_id)</label>
            <Input value={clientId} onChange={(e) => setClientId(e.target.value)} dir="ltr" />
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <KeyRound size={16} /> کلید خصوصی امضا
          {initial.has_private_key && (
            <Badge variant="success" size="sm">قبلاً ذخیره شده</Badge>
          )}
        </h3>
        <p className="text-xs text-[var(--text-muted)] mb-2">
          کلید خصوصی به فرمت PEM. اگر خالی بگذارید، کلید قبلی حفظ می‌شود.
        </p>
        <textarea
          value={privateKey}
          onChange={(e) => setPrivateKey(e.target.value)}
          placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----"
          dir="ltr"
          rows={6}
          className="w-full font-mono text-xs px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] focus:outline-none focus:border-[var(--brand-primary)]"
        />
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <KeyRound size={16} /> کلید عمومی سازمان امور مالیاتی
          {initial.has_org_public_key && (
            <Badge variant="success" size="sm">قبلاً ذخیره شده</Badge>
          )}
        </h3>
        <p className="text-xs text-[var(--text-muted)] mb-2">
          کلید عمومی سازمان (در فرایند pairing پایانه دریافت می‌شود) برای رمزنگاری
          صورتحساب در محیط واقعی لازم است. اگر خالی بگذارید، کلید قبلی حفظ می‌شود.
        </p>
        <textarea
          value={orgPublicKey}
          onChange={(e) => setOrgPublicKey(e.target.value)}
          placeholder="-----BEGIN PUBLIC KEY-----&#10;...&#10;-----END PUBLIC KEY-----"
          dir="ltr"
          rows={5}
          className="w-full font-mono text-xs px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] focus:outline-none focus:border-[var(--brand-primary)]"
        />
        <div className="mt-2">
          <label className="text-xs mb-1 block text-[var(--text-muted)]">شناسه کلید سازمان (Key ID)</label>
          <Input value={orgKeyId} onChange={(e) => setOrgKeyId(e.target.value)} dir="ltr" placeholder="اختیاری" />
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3">محیط اتصال</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">محیط</label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as 'sandbox' | 'production')}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)]"
            >
              <option value="sandbox">آزمایش (sandbox)</option>
              <option value="production">واقعی (production)</option>
            </select>
          </div>
          <div>
            <label className="text-xs mb-1 block text-[var(--text-muted)]">آدرس endpoint</label>
            <Input value={baseURL} onChange={(e) => setBaseURL(e.target.value)} dir="ltr" />
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--border-primary)] pt-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded"
          />
          <span className="text-sm font-medium">فعالسازی سرویس مؤدیان</span>
        </label>
        <p className="text-xs text-[var(--text-muted)] mt-1 pr-6">
          فقط در صورت فعال بودن، صورتحساب‌ها قابل ارسال هستند
        </p>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button onClick={onSave} loading={pending}>ذخیره تنظیمات</Button>
      </div>
    </div>
  );
}
