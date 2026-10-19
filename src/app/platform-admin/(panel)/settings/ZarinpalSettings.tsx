'use client';

// درگاه پرداخت خرید اشتراک (زرین‌پال): بدون شناسه‌ی پذیرنده خرید اشتراک با «درگاه پرداخت پیکربندی نشده است» رد می‌شود
import { useState, useTransition } from 'react';
import { CreditCard } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { saveZarinpalSettingsAction } from '@/features/platform-admin/actions';
import type { ZarinpalSettings as Settings } from '@/features/platform-admin/api';

const MERCHANT_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export function ZarinpalSettings({ initial }: { initial: Settings | null }) {
  const [saved, setSaved] = useState<Settings | null>(initial);
  const [merchant, setMerchant] = useState(initial?.merchant_id ?? '');
  const [sandbox, setSandbox] = useState(initial?.is_sandbox ?? false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const configured = !!saved?.merchant_id;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const m = merchant.trim();
    if (m && !MERCHANT_RE.test(m)) {
      setMsg({ type: 'error', text: 'شناسه‌ی پذیرنده‌ی زرین‌پال ۳۶ نویسه است (مثل xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)' });
      return;
    }
    start(async () => {
      const r = await saveZarinpalSettingsAction({ merchant_id: m, is_sandbox: sandbox });
      if (r.status === 'error') return setMsg({ type: 'error', text: r.message });
      setSaved(r.data);
      setMsg({ type: 'success', text: 'تنظیمات درگاه ذخیره شد' });
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-[var(--border-primary)] p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><CreditCard size={16} /> درگاه پرداخت اشتراک (زرین‌پال)</h2>
        <Badge variant={configured ? 'success' : 'danger'} size="sm">{configured ? 'پیکربندی شده' : 'پیکربندی نشده'}</Badge>
      </div>
      {!configured && (
        <p className="text-xs text-[var(--text-tertiary)]">تا شناسه‌ی پذیرنده وارد نشود، خرید و تمدید اشتراک توسط شرکت‌ها انجام نمی‌شود.</p>
      )}
      {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <FormField label="شناسه‌ی پذیرنده (Merchant ID)" htmlFor="zp_merchant">
        <Input id="zp_merchant" dir="ltr" value={merchant} onChange={(e) => setMerchant(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" maxLength={36} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-[var(--brand-primary)]" checked={sandbox} onChange={(e) => setSandbox(e.target.checked)} />
        حالت آزمایشی (sandbox) — پرداخت واقعی انجام نمی‌شود
      </label>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-tertiary)]">
          {saved?.updated_at && configured ? `آخرین ذخیره: ${new Date(saved.updated_at).toLocaleString('fa-IR')}` : ''}
        </span>
        <Button type="submit" loading={pending}>ذخیره</Button>
      </div>
    </form>
  );
}
