'use client';

import { useState } from 'react';
import { Alert, Button, Card, CardContent, Input } from '@/components/ui';
import { createShopDomainAction, deleteShopDomainAction, verifyShopDomainAction, type DomainRoutingSettings, type ShopDomain } from './actions';

export function DomainSettings({ tenantId, initial, routing }: { tenantId: string; initial: ShopDomain[]; routing: DomainRoutingSettings }) {
  const [domains, setDomains] = useState(initial);
  const [hostname, setHostname] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const create = async () => {
    setBusy('create'); setMessage(null);
    const result = await createShopDomainAction(tenantId, hostname);
    setBusy('');
    if (result.status === 'error') return setMessage({ ok: false, text: result.message });
    setDomains((current) => [...current, result.data]); setHostname('');
    setMessage({ ok: true, text: 'دامنه ثبت شد؛ رکورد TXT زیر را در DNS ایجاد کنید.' });
  };
  const verify = async (id: string) => {
    setBusy(id); setMessage(null);
    const result = await verifyShopDomainAction(tenantId, id); setBusy('');
    if (result.status === 'error') return setMessage({ ok: false, text: result.message });
    setDomains((current) => current.map((item) => item.id === id ? result.data : item));
    setMessage({ ok: true, text: 'مالکیت دامنه تأیید شد.' });
  };
  const remove = async (id: string) => {
    setBusy(id); setMessage(null);
    const result = await deleteShopDomainAction(tenantId, id); setBusy('');
    if (result.status === 'error') return setMessage({ ok: false, text: result.message });
    setDomains((current) => current.filter((item) => item.id !== id));
  };

  return <Card><CardContent className="space-y-4 p-5">
    <div><h2 className="font-semibold">دامنه اختصاصی</h2><p className="mt-1 text-xs leading-5 text-[var(--text-tertiary)]">مالکیت در هر دو حالت با TXT تأیید می‌شود. اگر فروشگاه روی زیرساخت ریکار میزبانی می‌شود، CNAME را روی <code dir="ltr">{routing.cname_target}</code> قرار دهید. اگر سایت مستقل روی سرور خودتان است، DNS را به همان سرور متصل نگه دارید و فقط از کلید اتصال پایین صفحه استفاده کنید.</p></div>
    {message && <Alert variant={message.ok ? 'success' : 'danger'}>{message.text}</Alert>}
    <div className="flex gap-2"><Input aria-label="دامنه اختصاصی" dir="ltr" value={hostname} onChange={(event) => setHostname(event.target.value)} placeholder="shop.example.com" /><Button type="button" onClick={create} loading={busy === 'create'} disabled={!hostname.trim()}>ثبت دامنه</Button></div>
    {domains.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">هنوز دامنه‌ای ثبت نشده است.</p> : <div className="space-y-3">{domains.map((domain) => <div key={domain.id} className="rounded-xl border border-[var(--border-secondary)] p-4">
      <div className="flex flex-wrap items-center gap-2"><strong dir="ltr" className="text-sm">{domain.hostname}</strong><span className={`rounded-full px-2 py-0.5 text-xs ${domain.status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{domain.status === 'verified' ? 'تأییدشده' : 'در انتظار DNS'}</span></div>
      {domain.status === 'pending' && <div className="mt-3 space-y-1 rounded-lg bg-[var(--bg-secondary)] p-3 text-xs"><div>نوع رکورد: <code>TXT</code></div><div>نام: <code dir="ltr" className="break-all">{domain.verification_name}</code></div><div>مقدار: <code dir="ltr" className="break-all">{domain.verification_value}</code></div></div>}
      <div className="mt-3 flex gap-2">{domain.status === 'pending' && <Button type="button" size="sm" onClick={() => verify(domain.id)} loading={busy === domain.id}>بررسی DNS</Button>}<Button type="button" size="sm" variant="danger" onClick={() => remove(domain.id)} disabled={busy === domain.id}>حذف</Button></div>
    </div>)}</div>}
  </CardContent></Card>;
}
