'use client';

import { useState } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';
import { Alert, Button, Card, CardContent, Input } from '@/components/ui';
import {
  createConnectorKeyAction,
  revokeConnectorKeyAction,
  type ConnectorKey,
  type ConnectorScope,
  type CreatedConnectorKey,
} from './actions';

const scopeOptions: { value: ConnectorScope; label: string }[] = [
  { value: 'catalog:read', label: 'خواندن کالا، قیمت و موجودی' },
  { value: 'orders:write', label: 'ثبت سفارش و درخواست کد تأیید' },
  { value: 'orders:read', label: 'رهگیری سفارش' },
  { value: 'events:read', label: 'خواندن تغییرات برای همگام‌سازی cache سایت' },
  { value: 'payments:write', label: 'شروع پرداخت آنلاین سفارش‌های سایت مستقل' },
];

export function ConnectorSettings({ tenantId, initial }: { tenantId: string; initial: ConnectorKey[] }) {
  const [keys, setKeys] = useState(initial);
  const [name, setName] = useState('وب‌سایت مستقل');
  const [origins, setOrigins] = useState('');
  const [scopes, setScopes] = useState<ConnectorScope[]>(scopeOptions.map((item) => item.value));
  const [created, setCreated] = useState<CreatedConnectorKey | null>(null);
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const toggleScope = (scope: ConnectorScope) => setScopes((current) => current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope]);
  const create = async () => {
    setBusy('create'); setError(''); setCreated(null);
    const allowedOrigins = origins.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
    const result = await createConnectorKeyAction(tenantId, { name, scopes, allowed_origins: allowedOrigins });
    setBusy('');
    if (result.status === 'error') return setError(result.message);
    setCreated(result.data); setKeys((current) => [result.data, ...current]);
  };
  const revoke = async (id: string) => {
    setBusy(id); setError('');
    const result = await revokeConnectorKeyAction(tenantId, id); setBusy('');
    if (result.status === 'error') return setError(result.message);
    setKeys((current) => current.map((key) => key.id === id ? { ...key, revoked_at: new Date().toISOString() } : key));
  };
  const copy = async () => {
    if (!created) return;
    try { await navigator.clipboard.writeText(created.secret); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { setError('کپی خودکار ممکن نشد؛ کلید را دستی کپی کنید.'); }
  };

  return <Card><CardContent className="space-y-5 p-5">
    <div className="flex items-start gap-3"><KeyRound className="mt-0.5 text-[var(--color-brand-600)]" size={20} /><div><h2 className="font-semibold">اتصال وب‌سایت مستقل</h2><p className="mt-1 text-xs leading-5 text-[var(--text-tertiary)]">وب‌سایت روی سرور شما از API نسخه‌دار ریکار کالا و موجودی را می‌خواند و سفارش را در همان انبار ثبت می‌کند. کلید را فقط در متغیر محیطی سمت سرور نگه دارید و هرگز داخل کد مرورگر قرار ندهید.</p></div></div>
    {error && <Alert variant="danger">{error}</Alert>}
    {created && <Alert variant="warning"><div className="space-y-2"><strong>این کلید فقط همین یک‌بار نمایش داده می‌شود.</strong><div className="flex items-center gap-2"><code dir="ltr" className="min-w-0 flex-1 break-all rounded bg-black/5 p-2 text-xs">{created.secret}</code><Button type="button" size="sm" variant="outline" onClick={copy} iconStart={copied ? <Check size={14} /> : <Copy size={14} />}>{copied ? 'کپی شد' : 'کپی'}</Button></div></div></Alert>}
    <div className="grid gap-4 md:grid-cols-2">
      <label className="space-y-1 text-sm"><span>نام اتصال</span><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="مثلاً سایت اصلی" /></label>
      <label className="space-y-1 text-sm"><span>دامنه‌های مجاز (اختیاری)</span><Input dir="ltr" value={origins} onChange={(event) => setOrigins(event.target.value)} placeholder="https://shop.example.com" /><span className="block text-xs text-[var(--text-tertiary)]">فقط زیردامنه فروشگاه یا دامنه اختصاصی تأییدشده پذیرفته می‌شود.</span></label>
    </div>
    <fieldset className="space-y-2"><legend className="mb-2 text-sm font-medium">سطح دسترسی</legend>{scopeOptions.map((option) => <label key={option.value} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={scopes.includes(option.value)} onChange={() => toggleScope(option.value)} /><span>{option.label}</span><code dir="ltr" className="text-xs text-[var(--text-tertiary)]">{option.value}</code></label>)}</fieldset>
    <div className="flex flex-wrap items-center gap-3"><Button type="button" onClick={create} loading={busy === 'create'} disabled={!name.trim() || scopes.length === 0}>ساخت کلید اتصال</Button><code dir="ltr" className="text-xs text-[var(--text-tertiary)]">/api/v1/storefront-connector/v1</code></div>
    <div className="space-y-3"><h3 className="text-sm font-medium">کلیدهای ساخته‌شده</h3>{keys.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">هنوز کلیدی ساخته نشده است.</p> : keys.map((key) => <div key={key.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-secondary)] p-4"><div><div className="flex flex-wrap items-center gap-2"><strong className="text-sm">{key.name}</strong><code dir="ltr" className="text-xs">{key.key_prefix}…</code><span className={`rounded-full px-2 py-0.5 text-xs ${key.revoked_at ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>{key.revoked_at ? 'لغوشده' : 'فعال'}</span></div><p className="mt-1 text-xs text-[var(--text-tertiary)]">{key.scopes.join(' · ')}{key.last_used_at ? ` · آخرین استفاده: ${new Date(key.last_used_at).toLocaleString('fa-IR')}` : ' · هنوز استفاده نشده'}</p></div>{!key.revoked_at && <Button type="button" size="sm" variant="danger" loading={busy === key.id} onClick={() => revoke(key.id)}>لغو کلید</Button>}</div>)}</div>
  </CardContent></Card>;
}
