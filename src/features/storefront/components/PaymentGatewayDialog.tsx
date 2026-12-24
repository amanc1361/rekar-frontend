'use client';

import { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormField } from '@/components/ui/FormField';
import { Switch } from './Switch';
import { PAYMENT_PROVIDER_LABELS } from '../helpers';
import type {
  PaymentGatewayResponse,
  UpsertPaymentGatewayRequest,
} from '@/types/api';

type Props = {
  existing: PaymentGatewayResponse | null;
  onClose: () => void;
  onSubmit: (input: UpsertPaymentGatewayRequest) => void;
};

const PROVIDERS = [
  { value: 'zarinpal', label: 'زرین‌پال', credLabel: 'Merchant ID', credHint: 'کد پذیرنده از پنل زرین‌پال (UUID ۳۶ کاراکتری)', credPlaceholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', note: 'نیازمند کد اقتصادی و سایت فعال؛ Sandbox دارد.' },
  { value: 'zibal',    label: 'زیبال',    credLabel: 'Merchant', credHint: 'کد مرچنت از پنل زیبال — برای تست، Sandbox را فعال کنید', credPlaceholder: 'مثلاً 5f3e...', note: 'اتصال ساده و سریع؛ مناسب فروشگاه‌های کوچک.' },
  { value: 'payping',  label: 'پی‌پینگ',  credLabel: 'Token', credHint: 'توکن API از پنل پی‌پینگ (توسعه‌دهندگان → ساخت توکن)', credPlaceholder: 'eyJhbGciOi...', note: 'اتصال بدون مدارک سنگین؛ مبالغ به تومان.' },
  { value: 'parsian',  label: 'بانک پارسیان', credLabel: 'PIN پذیرنده', credHint: 'LoginAccount یا PIN صادرشده از تجارت الکترونیک پارسیان', credPlaceholder: 'PIN پذیرنده', note: 'پرداخت SOAP پارسیان؛ مبلغ به ریال و تأیید تراکنش سمت سرور.' },
];

export function PaymentGatewayDialog({ existing, onClose, onSubmit }: Props) {
  const isEdit = !!existing;

  const [provider, setProvider] = useState(existing?.provider ?? 'zarinpal');
  const [merchantId, setMerchantId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [callbackUrl, setCallbackUrl] = useState(existing?.callback_url ?? '');
  const [isEnabled, setIsEnabled] = useState(existing?.is_enabled ?? true);
  const [isSandbox, setIsSandbox] = useState(existing?.is_sandbox ?? false);
  const [isDefault, setIsDefault] = useState(existing?.is_default ?? false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!merchantId.trim() && !isEdit && !(provider === 'zibal' && isSandbox)) {
      setError('Merchant ID لازم است');
      return;
    }

    onSubmit({
      provider,
      is_enabled: isEnabled,
      is_sandbox: provider === 'parsian' ? false : isSandbox,
      is_default: isDefault,
      merchant_id: merchantId.trim() || (provider === 'zibal' && isSandbox && !isEdit ? 'zibal' : ''),
      api_key: apiKey.trim() || undefined,
      callback_url: callbackUrl.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 anim-fade-in"
      style={{ background: 'rgba(0,0,0,0.45)' }}
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-primary)] max-w-lg w-full anim-scale-in max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between p-5"
          style={{ borderBottom: '1px solid var(--border-primary)' }}
        >
          <div>
            <h3 className="font-bold text-[var(--text-primary)]">
              {isEdit ? `ویرایش درگاه ${PAYMENT_PROVIDER_LABELS[provider]?.name ?? provider}` : 'افزودن درگاه جدید'}
            </h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
              اطلاعات حساب پذیرنده درگاه پرداخت
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            aria-label="بستن"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-5 space-y-4">
            {/* Provider select (فقط در create) */}
            {!isEdit && (
              <FormField label="درگاه پرداخت" required>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm focus:outline-none focus:border-[var(--color-brand-600)]"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </FormField>
            )}

            <FormField
              label={PROVIDERS.find((p) => p.value === provider)?.credLabel ?? "Merchant ID"}
              required
              hint={
                isEdit
                  ? 'برای حفظ مقدار فعلی، خالی بگذارید؛ فقط برای تغییر مرچنت، مقدار جدید را وارد کنید.'
                  : `${PROVIDERS.find((p) => p.value === provider)?.credHint ?? ''} — ${PROVIDERS.find((p) => p.value === provider)?.note ?? ''}`
              }
            >
              <Input
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                placeholder={
                  isEdit
                    ? existing?.merchant_id_masked
                    : (PROVIDERS.find((p) => p.value === provider)?.credPlaceholder ?? '')
                }
                dir="ltr"
                className="font-mono text-xs"
              />
            </FormField>

            <FormField label="Callback URL" hint={provider === 'parsian' ? 'آدرس عمومی API رکار + /public/shop/{زیردامنه‌فروشگاه}/payment/parsian/callback را در پنل پارسیان ثبت کنید. اگر اینجا خالی باشد، مقدار پیش‌فرض سرور استفاده می‌شود.' : 'اختیاری — آدرسی که درگاه کاربر را به آن برمی‌گرداند. اگر خالی، از تنظیمات سیستم استفاده می‌شود.'}>
              <Input
                value={callbackUrl}
                onChange={(e) => setCallbackUrl(e.target.value)}
                placeholder={provider === 'parsian' ? 'https://api.example.com/public/shop/store/payment/parsian/callback' : 'https://api.example.com/public/shop/store/payment/callback'}
                dir="ltr"
              />
            </FormField>

            <ToggleRow
              label="فعال"
              desc="اگر غیرفعال شود، در فروشگاه نمایش داده نمی‌شود"
              checked={isEnabled}
              onChange={setIsEnabled}
            />
            {provider !== 'parsian' && (
              <ToggleRow
                label="حالت آزمایشی (Sandbox)"
                desc="برای تست بدون پرداخت واقعی — از sandbox درگاه استفاده می‌کند"
                checked={isSandbox}
                onChange={setIsSandbox}
              />
            )}
            <ToggleRow
              label="درگاه پیش‌فرض"
              desc="در فروشگاه به‌عنوان درگاه پیش‌فرض نمایش داده می‌شود"
              checked={isDefault}
              onChange={setIsDefault}
            />

            {error && (
              <div
                className="rounded-lg p-3 flex items-start gap-2 text-xs"
                style={{
                  background: 'var(--danger-bg)',
                  color: 'var(--danger)',
                }}
              >
                <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div
            className="flex justify-end gap-2 p-5"
            style={{ borderTop: '1px solid var(--border-primary)' }}
          >
            <Button type="button" variant="ghost" size="md" onClick={onClose}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" size="md">
              {isEdit ? 'ذخیره تغییرات' : 'افزودن'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ToggleRow({
  label, desc, checked, onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--text-primary)]">{label}</div>
        <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{desc}</div>
      </div>
      <Switch checked={checked} onChange={onChange} />
    </div>
  );
}
