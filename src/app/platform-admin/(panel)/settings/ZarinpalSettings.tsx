'use client';

// درگاه پرداخت خرید و تمدید اشتراک پلتفرم
import { useState, useTransition } from 'react';
import { CreditCard } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { saveZarinpalSettingsAction } from '@/features/platform-admin/actions';
import type { ZarinpalSettings as Settings } from '@/features/platform-admin/api';

const MERCHANT_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export function ZarinpalSettings({ initial }: { initial: Settings | null }) {
  const [saved, setSaved] = useState<Settings | null>(initial);
  const [merchant, setMerchant] = useState(initial?.merchant_id ?? '');
  const [provider, setProvider] = useState<'zarinpal' | 'parsian' | 'zibal'>(initial?.provider ?? 'zarinpal');
  const [parsianPin, setParsianPin] = useState('');
  const [zibalMerchant, setZibalMerchant] = useState('');
  const [sandbox, setSandbox] = useState(initial?.is_sandbox ?? false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const configured = provider === 'parsian' ? !!saved?.has_parsian_pin : provider === 'zibal' ? !!saved?.has_zibal_merchant || (saved?.provider === 'zibal' && saved.is_sandbox) : !!saved?.merchant_id;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const m = merchant.trim();
    if (provider === 'zarinpal' && m && !MERCHANT_RE.test(m)) {
      setMsg({ type: 'error', text: 'شناسه‌ی پذیرنده‌ی زرین‌پال ۳۶ نویسه است (مثل xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)' });
      return;
    }
    if (provider === 'zibal' && !sandbox && !zibalMerchant.trim() && !saved?.has_zibal_merchant) {
      setMsg({ type: 'error', text: 'مرچنت زیبال را وارد کنید یا حالت آزمایشی را فعال کنید.' });
      return;
    }
    start(async () => {
      const r = await saveZarinpalSettingsAction({ provider, merchant_id: m, parsian_pin: parsianPin.trim() || undefined, zibal_merchant: zibalMerchant.trim() || undefined, is_sandbox: provider !== 'parsian' && sandbox });
      if (r.status === 'error') return setMsg({ type: 'error', text: r.message });
      setSaved(r.data);
      setProvider(r.data.provider);
      setParsianPin('');
      setZibalMerchant('');
      setMsg({ type: 'success', text: 'تنظیمات درگاه ذخیره شد' });
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-[var(--border-primary)] p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><CreditCard size={16} /> درگاه پرداخت اشتراک پلتفرم</h2>
        <Badge variant={configured ? 'success' : 'danger'} size="sm">{configured ? 'پیکربندی شده' : 'پیکربندی نشده'}</Badge>
      </div>
      {!configured && (
        <p className="text-xs text-[var(--text-tertiary)]">این تنظیم درگاه پرداخت خرید و تمدید اشتراک شرکت‌ها در Rekar را مشخص می‌کند.</p>
      )}
      {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <FormField label="درگاه بانکی" htmlFor="subscription_provider">
        <select id="subscription_provider" value={provider} onChange={(e) => setProvider(e.target.value as 'zarinpal' | 'parsian' | 'zibal')} className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 text-sm">
          <option value="zarinpal">زرین‌پال</option>
          <option value="parsian">بانک پارسیان</option>
          <option value="zibal">زیبال</option>
        </select>
      </FormField>
      {provider !== 'parsian' ? (
        <>
          {provider === 'zibal' ? (
            <FormField label="مرچنت زیبال" htmlFor="zibal_merchant" hint={saved?.has_zibal_merchant ? 'مرچنت ذخیره شده است؛ برای حفظ آن این فیلد را خالی بگذارید.' : 'کد مرچنت را از پنل زیبال دریافت کنید؛ در حالت آزمایشی نیازی به وارد کردن آن نیست.'}>
              <Input id="zibal_merchant" type="password" autoComplete="new-password" dir="ltr" value={zibalMerchant} onChange={(e) => setZibalMerchant(e.target.value)} placeholder={saved?.has_zibal_merchant ? '••••••••••••' : 'کد مرچنت زیبال'} />
            </FormField>
          ) : (
            <FormField label="شناسه‌ی پذیرنده (Merchant ID)" htmlFor="zp_merchant">
              <Input id="zp_merchant" dir="ltr" value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" maxLength={36} />
            </FormField>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[var(--brand-primary)]" checked={sandbox} onChange={(e) => setSandbox(e.target.checked)} />
            حالت آزمایشی (sandbox) — پرداخت واقعی انجام نمی‌شود
          </label>
        </>
      ) : (
        <FormField label="PIN پذیرندهٔ پارسیان (LoginAccount)" htmlFor="parsian_pin" hint={saved?.has_parsian_pin ? 'PIN ذخیره شده است؛ برای حفظ آن این فیلد را خالی بگذارید.' : 'PIN پذیرنده‌ای که از تجارت الکترونیک پارسیان دریافت کرده‌اید.'}>
          <Input id="parsian_pin" type="password" autoComplete="new-password" dir="ltr" value={parsianPin} onChange={(e) => setParsianPin(e.target.value)} placeholder={saved?.has_parsian_pin ? '••••••••••••' : 'PIN پذیرنده'} />
        </FormField>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-tertiary)]">
          {saved?.updated_at && configured ? `آخرین ذخیره: ${new Date(saved.updated_at).toLocaleString('fa-IR')}` : ''}
        </span>
        <Button type="submit" loading={pending}>ذخیره</Button>
      </div>
    </form>
  );
}
