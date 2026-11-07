'use client';

import { useState, useTransition } from 'react';
import { Globe2 } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { saveStorefrontDomainRoutingAction } from '@/features/platform-admin/actions';
import type { StorefrontDomainRoutingSettings } from '@/features/platform-admin/api';

export function StorefrontDomainRouting({ initial }: { initial: StorefrontDomainRoutingSettings }) {
  const [platformHosts, setPlatformHosts] = useState(initial.platform_hosts.join('\n'));
  const [baseDomain, setBaseDomain] = useState(initial.storefront_base_domain);
  const [cnameTarget, setCnameTarget] = useState(initial.cname_target);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const submit = (event: React.FormEvent) => {
    event.preventDefault(); setMessage(null);
    start(async () => {
      const result = await saveStorefrontDomainRoutingAction({ platform_hosts: platformHosts.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean), storefront_base_domain: baseDomain.trim(), cname_target: cnameTarget.trim() });
      setMessage(result.status === 'success' ? { ok: true, text: 'تنظیمات مسیریابی دامنه ذخیره شد.' } : { ok: false, text: result.message });
      if (result.status === 'success') { setPlatformHosts(result.data.platform_hosts.join('\n')); setBaseDomain(result.data.storefront_base_domain); setCnameTarget(result.data.cname_target); }
    });
  };
  return <form onSubmit={submit} className="space-y-4 rounded-lg border border-[var(--border-primary)] p-5">
    <h2 className="flex items-center gap-2 font-semibold"><Globe2 size={16} /> مسیریابی دامنه فروشگاه‌ها</h2>
    <p className="text-xs leading-5 text-[var(--text-tertiary)]">این مقادیر سراسری هستند. دامنه اختصاصی هر فروشگاه توسط مدیر همان فروشگاه ثبت و تأیید می‌شود.</p>
    {message && <Alert variant={message.ok ? 'success' : 'danger'}>{message.text}</Alert>}
    <FormField label="دامنه‌های اصلی پلتفرم" hint="هر دامنه در یک خط؛ این دامنه‌ها به پنل اصلی می‌روند."><textarea dir="ltr" rows={3} value={platformHosts} onChange={(e) => setPlatformHosts(e.target.value)} className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] p-3 text-sm" /></FormField>
    <FormField label="دامنه پایه زیردامنه فروشگاه‌ها"><Input dir="ltr" value={baseDomain} onChange={(e) => setBaseDomain(e.target.value)} placeholder="shops.example.com" /></FormField>
    <FormField label="مقصد CNAME دامنه‌های اختصاصی"><Input dir="ltr" value={cnameTarget} onChange={(e) => setCnameTarget(e.target.value)} placeholder="edge.example.com" /></FormField>
    <div className="flex justify-end"><Button type="submit" loading={pending}>ذخیره تنظیمات دامنه</Button></div>
  </form>;
}
