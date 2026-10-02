'use client';

import { useState, useTransition } from 'react';
import { KeyRound, PlugZap, Save } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { saveMoadianSettingsAction, testMoadianConnectionAction } from './actions';
import type { MoadianSettings, TestResult } from './types';

/**
 * تنظیمات اتصال سامانه مودیان (هر شرکت). کلید خصوصی فقط فرستاده می‌شود و پس از ذخیره هرگز
 * نمایش داده نمی‌شود (فقط اثرانگشت). آدرس API رسمی از پیکربندی سرور است، نه ورودی کاربر.
 */
export function MoadianSettingsForm({ tenantId, initial }: { tenantId: string; initial: MoadianSettings }) {
  const [s, setS] = useState(initial);
  const [memoryId, setMemoryId] = useState(initial.memory_id);
  const [economicCode, setEconomicCode] = useState(initial.economic_code);
  const [key, setKey] = useState('');
  const [cert, setCert] = useState('');
  const [active, setActive] = useState(initial.is_active);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [test, setTest] = useState<TestResult | null>(null);
  const [pending, start] = useTransition();

  const save = () => start(async () => {
    const r = await saveMoadianSettingsAction(tenantId, { memory_id: memoryId, economic_code: economicCode, private_key_pem: key, certificate_pem: cert, is_active: active });
    if (r.status === 'error') return setMsg({ ok: false, text: r.message });
    setS(r.data);
    setKey(''); // کلید پس از ذخیره در حافظه‌ی مرورگر نمی‌ماند
    setCert('');
    setMsg({ ok: true, text: 'تنظیمات ذخیره شد' });
  });
  const runTest = () => start(async () => {
    const r = await testMoadianConnectionAction(tenantId);
    if (r.status === 'error') return setMsg({ ok: false, text: r.message });
    setTest(r.data);
  });

  return (
    <form className="max-w-3xl space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {msg && <Alert variant={msg.ok ? 'success' : 'danger'}>{msg.text}</Alert>}
      <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-5 md:grid-cols-2">
        <FormField label="شناسه‌ی یکتای حافظه‌ی مالیاتی" htmlFor="m_mem">
          <Input id="m_mem" dir="ltr" value={memoryId} onChange={(e) => setMemoryId(e.target.value)} maxLength={20} />
        </FormField>
        <FormField label="کد اقتصادی فروشنده" htmlFor="m_eco">
          <Input id="m_eco" dir="ltr" inputMode="numeric" value={economicCode} onChange={(e) => setEconomicCode(e.target.value)} maxLength={14} />
        </FormField>
        <div className="md:col-span-2">
          <FormField label="کلید خصوصی (PEM)" htmlFor="m_key"
            hint={s.key_configured ? `کلید ثبت شده است — اثرانگشت: ${s.key_fingerprint.slice(0, 16)}… (برای جایگزینی، کلید تازه را وارد کنید)` : 'کلید خصوصی RSA یا EC در قالب PEM'}>
            <textarea id="m_key" dir="ltr" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)}
              placeholder={s.key_configured ? '•••• کلید ذخیره‌شده نمایش داده نمی‌شود ••••' : '-----BEGIN PRIVATE KEY-----'}
              className="min-h-28 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 font-mono text-xs" />
          </FormField>
        </div>
        <div className="md:col-span-2">
          <FormField label="گواهی (PEM، در صورت نیاز)" htmlFor="m_cert" hint={s.certificate_configured ? 'گواهی ثبت شده است' : undefined}>
            <textarea id="m_cert" dir="ltr" spellCheck={false} value={cert} onChange={(e) => setCert(e.target.value)}
              className="min-h-20 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 font-mono text-xs" />
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> اتصال فعال</label>
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <KeyRound size={13} /> اتصال رسمی: <Badge variant="warning" size="sm">{s.official_connection}</Badge>
        </div>
      </section>
      <div className="flex gap-2">
        <Button type="submit" variant="primary" iconStart={<Save size={15} />} loading={pending}>ذخیره</Button>
        <Button type="button" variant="secondary" iconStart={<PlugZap size={15} />} disabled={pending} onClick={runTest}>تست ارتباط</Button>
      </div>
      {test && (
        <Alert variant={test.configuration_ok ? 'info' : 'danger'}>
          <div className="space-y-1 text-sm">
            <div>تنظیمات محلی: <b>{test.configuration_ok ? 'کامل و کلید معتبر' : 'ناقص'}</b></div>
            {test.problems?.map((p) => <div key={p}>• {p}</div>)}
            <div>بررسی رسمی: {test.official}</div>
          </div>
        </Alert>
      )}
    </form>
  );
}
