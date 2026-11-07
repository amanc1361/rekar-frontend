'use client';

import { useState } from 'react';
import { Check, Copy, RadioTower } from 'lucide-react';
import { Alert, Button, Card, CardContent, Input } from '@/components/ui';
import {
  createWebhookEndpointAction,
  deleteWebhookEndpointAction,
  retryWebhookDeliveryAction,
  webhookDeliveriesAction,
  type CreatedWebhookEndpoint,
  type WebhookDelivery,
  type WebhookEndpoint,
  type WebhookEvent,
} from './actions';

const eventOptions: { value: WebhookEvent; label: string }[] = [
  { value: 'product.updated', label: 'تغییر کالا، قیمت یا موجودی' },
  { value: 'product.deleted', label: 'حذف کالا' },
  { value: 'store.updated', label: 'تغییر تنظیمات فروشگاه' },
  { value: 'shipping.updated', label: 'تغییر روش‌های ارسال' },
  { value: 'order.created', label: 'سفارش جدید' },
  { value: 'order.updated', label: 'تغییر وضعیت سفارش' },
];

const statusLabel: Record<WebhookDelivery['status'], string> = {
  pending: 'در صف', delivering: 'در حال ارسال', succeeded: 'موفق', dead: 'ناموفق نهایی',
};

export function WebhookSettings({ tenantId, initial }: { tenantId: string; initial: WebhookEndpoint[] }) {
  const [endpoints, setEndpoints] = useState(initial);
  const [name, setName] = useState('وب‌سایت مستقل');
  const [url, setURL] = useState('');
  const [events, setEvents] = useState<WebhookEvent[]>(eventOptions.map((item) => item.value));
  const [created, setCreated] = useState<CreatedWebhookEndpoint | null>(null);
  const [deliveries, setDeliveries] = useState<Record<string, WebhookDelivery[]>>({});
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const toggleEvent = (event: WebhookEvent) => setEvents((current) => current.includes(event) ? current.filter((item) => item !== event) : [...current, event]);
  const create = async () => {
    setBusy('create'); setError(''); setCreated(null);
    const result = await createWebhookEndpointAction(tenantId, { name, url, events }); setBusy('');
    if (result.status === 'error') return setError(result.message);
    setCreated(result.data); setEndpoints((current) => [result.data, ...current]); setURL('');
  };
  const remove = async (id: string) => {
    setBusy(id); setError('');
    const result = await deleteWebhookEndpointAction(tenantId, id); setBusy('');
    if (result.status === 'error') return setError(result.message);
    setEndpoints((current) => current.filter((item) => item.id !== id));
  };
  const loadDeliveries = async (id: string) => {
    if (open === id) return setOpen('');
    setBusy(`load-${id}`); setError('');
    const result = await webhookDeliveriesAction(tenantId, id); setBusy('');
    if (result.status === 'error') return setError(result.message);
    setDeliveries((current) => ({ ...current, [id]: result.data })); setOpen(id);
  };
  const retry = async (endpointId: string, deliveryId: string) => {
    setBusy(deliveryId); setError('');
    const result = await retryWebhookDeliveryAction(tenantId, deliveryId); setBusy('');
    if (result.status === 'error') return setError(result.message);
    setDeliveries((current) => ({ ...current, [endpointId]: (current[endpointId] ?? []).map((item) => item.id === deliveryId ? { ...item, status: 'pending', attempts: 0, last_error: '' } : item) }));
  };
  const copy = async () => {
    if (!created) return;
    try { await navigator.clipboard.writeText(created.signing_secret); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { setError('کپی خودکار ممکن نشد؛ secret را دستی کپی کنید.'); }
  };

  return <Card><CardContent className="space-y-5 p-5">
    <div className="flex items-start gap-3"><RadioTower className="mt-0.5 text-[var(--color-brand-600)]" size={20} /><div><h2 className="font-semibold">Webhook بلادرنگ</h2><p className="mt-1 text-xs leading-5 text-[var(--text-tertiary)]">ریکار تغییرات تأییدشده را پس از commit با امضای HMAC ارسال می‌کند. شکست مقصد روی فروش یا موجودی اثر نمی‌گذارد و ارسال با فاصله افزایشی تکرار می‌شود.</p></div></div>
    {error && <Alert variant="danger">{error}</Alert>}
    {created && <Alert variant="warning"><div className="space-y-2"><strong>Signing secret فقط همین یک‌بار نمایش داده می‌شود.</strong><div className="flex items-center gap-2"><code dir="ltr" className="min-w-0 flex-1 break-all rounded bg-black/5 p-2 text-xs">{created.signing_secret}</code><Button type="button" size="sm" variant="outline" onClick={copy} iconStart={copied ? <Check size={14} /> : <Copy size={14} />}>{copied ? 'کپی شد' : 'کپی'}</Button></div></div></Alert>}
    <div className="grid gap-4 md:grid-cols-2"><label className="space-y-1 text-sm"><span>نام مقصد</span><Input value={name} onChange={(event) => setName(event.target.value)} /></label><label className="space-y-1 text-sm"><span>نشانی HTTPS مقصد</span><Input dir="ltr" value={url} onChange={(event) => setURL(event.target.value)} placeholder="https://shop.example.com/api/rekar/webhook" /></label></div>
    <fieldset className="grid gap-2 md:grid-cols-2"><legend className="mb-2 text-sm font-medium">رویدادهای ارسالی</legend>{eventOptions.map((option) => <label key={option.value} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={events.includes(option.value)} onChange={() => toggleEvent(option.value)} /><span>{option.label}</span><code dir="ltr" className="text-xs text-[var(--text-tertiary)]">{option.value}</code></label>)}</fieldset>
    <Button type="button" onClick={create} loading={busy === 'create'} disabled={!name.trim() || !url.trim() || events.length === 0}>ساخت webhook</Button>
    <div className="space-y-3"><h3 className="text-sm font-medium">مقصدهای ثبت‌شده</h3>{endpoints.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">هنوز webhook ثبت نشده است.</p> : endpoints.map((endpoint) => <div key={endpoint.id} className="rounded-xl border border-[var(--border-secondary)] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><strong className="text-sm">{endpoint.name}</strong><span className={`rounded-full px-2 py-0.5 text-xs ${endpoint.consecutive_failures ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{endpoint.consecutive_failures ? `${endpoint.consecutive_failures} خطای متوالی` : 'فعال'}</span></div><code dir="ltr" className="mt-1 block break-all text-xs text-[var(--text-tertiary)]">{endpoint.url}</code><p className="mt-1 text-xs text-[var(--text-tertiary)]">{endpoint.last_success_at ? `آخرین موفق: ${new Date(endpoint.last_success_at).toLocaleString('fa-IR')}` : 'هنوز ارسال موفقی ثبت نشده است'}</p></div><div className="flex gap-2"><Button type="button" size="sm" variant="outline" loading={busy === `load-${endpoint.id}`} onClick={() => loadDeliveries(endpoint.id)}>{open === endpoint.id ? 'بستن ارسال‌ها' : 'تاریخچه ارسال'}</Button><Button type="button" size="sm" variant="danger" loading={busy === endpoint.id} onClick={() => remove(endpoint.id)}>حذف</Button></div></div>
      {open === endpoint.id && <div className="mt-4 space-y-2 border-t border-[var(--border-secondary)] pt-3">{(deliveries[endpoint.id] ?? []).length === 0 ? <p className="text-xs text-[var(--text-tertiary)]">هنوز ارسالی وجود ندارد.</p> : deliveries[endpoint.id].map((delivery) => <div key={delivery.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-secondary)] p-3 text-xs"><div><strong dir="ltr">{delivery.event_type}</strong><span className="mx-2">{statusLabel[delivery.status]}</span><span>{delivery.attempts} تلاش</span>{delivery.response_code && <span className="mx-2" dir="ltr">HTTP {delivery.response_code}</span>}{delivery.last_error && <p className="mt-1 text-[var(--danger)]">{delivery.last_error}</p>}</div>{delivery.status === 'dead' && <Button type="button" size="sm" variant="outline" loading={busy === delivery.id} onClick={() => retry(endpoint.id, delivery.id)}>تلاش مجدد</Button>}</div>)}</div>}
    </div>)}</div>
  </CardContent></Card>;
}
