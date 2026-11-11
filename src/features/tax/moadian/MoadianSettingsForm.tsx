'use client';

import { useState, useTransition } from 'react';
import { KeyRound, PlugZap, Save } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { getMoadianSettingsAuditAction, saveMoadianSettingsAction, testMoadianConnectionAction } from './actions';
import type { MoadianSettings, SettingsAuditEntry, TestResult } from './types';
import { MoadianKeyGenerator } from './MoadianKeyGenerator';

const AUDIT_LABEL: Record<string, string> = {
  api_version: 'نسخه اتصال', vat_called: 'وضعیت فراخوان ارزش افزوده', memory_id: 'شناسه حافظه', economic_code: 'کد اقتصادی', is_active: 'وضعیت اتصال',
  private_key_replaced: 'جایگزینی کلید', private_key_removed: 'حذف کلید', private_key_reencrypted: 'بازرمزنگاری کلید',
  certificate_replaced: 'جایگزینی گواهی', certificate_removed: 'حذف گواهی',
};

/**
 * تنظیمات اتصال سامانه مودیان (هر شرکت). کلید خصوصی فقط فرستاده می‌شود و پس از ذخیره هرگز
 * نمایش داده نمی‌شود (فقط اثرانگشت). آدرس API رسمی از پیکربندی سرور است، نه ورودی کاربر.
 */
export function MoadianSettingsForm({ tenantId, initial, audit: initialAudit }: { tenantId: string; initial: MoadianSettings; audit: SettingsAuditEntry[] }) {
  const [s, setS] = useState(initial);
  const [apiVersion, setApiVersion] = useState<'v1' | 'v2'>(initial.api_version || 'v1');
  const [vatCalled, setVATCalled] = useState(initial.vat_called ?? true);
  const [memoryId, setMemoryId] = useState(initial.memory_id);
  const [economicCode, setEconomicCode] = useState(initial.economic_code);
  const [key, setKey] = useState('');
  const [cert, setCert] = useState('');
  const [removeKey, setRemoveKey] = useState(false);
  const [removeCert, setRemoveCert] = useState(false);
  const [active, setActive] = useState(initial.is_active);
  const [audit, setAudit] = useState(initialAudit);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [test, setTest] = useState<TestResult | null>(null);
  const [pending, start] = useTransition();
  const dirty = apiVersion !== s.api_version || vatCalled !== s.vat_called || memoryId !== s.memory_id || economicCode !== s.economic_code || active !== s.is_active || key !== '' || cert !== '' || removeKey || removeCert;
  const changed = () => { setTest(null); setMsg(null); };

  const save = () => start(async () => {
    const r = await saveMoadianSettingsAction(tenantId, { api_version: apiVersion, vat_called: vatCalled, memory_id: memoryId, economic_code: economicCode, private_key_pem: key, certificate_pem: cert, remove_private_key: removeKey, remove_certificate: removeCert, is_active: active });
    if (r.status === 'error') return setMsg({ ok: false, text: r.message });
    setS(r.data);
    setApiVersion(r.data.api_version);
    setVATCalled(r.data.vat_called);
    setMemoryId(r.data.memory_id);
    setEconomicCode(r.data.economic_code);
    setActive(r.data.is_active);
    setKey(''); // کلید پس از ذخیره در حافظه‌ی مرورگر نمی‌ماند
    setCert('');
    setRemoveKey(false);
    setRemoveCert(false);
    setTest(null);
    const a = await getMoadianSettingsAuditAction(tenantId);
    if (a.status === 'success') setAudit(a.data);
    setMsg({ ok: true, text: 'تنظیمات ذخیره شد' });
  });
  const runTest = () => start(async () => {
    if (dirty) return setMsg({ ok: false, text: 'برای تست ارتباط، ابتدا تغییرات فعلی را ذخیره کنید.' });
    const r = await testMoadianConnectionAction(tenantId);
    if (r.status === 'error') return setMsg({ ok: false, text: r.message });
    setTest(r.data);
  });
  const generatedKeySaved = (next: MoadianSettings) => {
    setS(next);
    setApiVersion(next.api_version);
    setVATCalled(next.vat_called);
    setMemoryId(next.memory_id);
    setEconomicCode(next.economic_code);
    setActive(next.is_active);
    setKey('');
    setRemoveKey(false);
    changed();
    void getMoadianSettingsAuditAction(tenantId).then((a) => { if (a.status === 'success') setAudit(a.data); });
  };

  return (
    <div className="max-w-3xl space-y-4">
      {msg && <Alert variant={msg.ok ? 'success' : 'danger'}>{msg.text}</Alert>}
      
      <MoadianKeyGenerator tenantId={tenantId} settings={s} onSettingsChanged={generatedKeySaved} />
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <section className="grid gap-4 rounded-xl border border-[var(--border-primary)] p-5 md:grid-cols-2">
        <FormField label="نسخه اتصال سامانه مودیان" htmlFor="m_api_version" hint={apiVersion === 'v1' ? 'پیش‌فرض فعلی؛ گواهی X.509 لازم نیست' : 'نسخه گواهی‌محور؛ گواهی X.509 الزامی است'}>
          <select id="m_api_version" value={apiVersion} onChange={(e) => { changed(); setApiVersion(e.target.value as 'v1' | 'v2'); }} className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
            <option value="v1">API v1 (پیش‌فرض)</option>
            <option value="v2">API v2 (گواهی‌محور)</option>
          </select>
        </FormField>
        <div />
        <FormField label="وضعیت فراخوان مالیات بر ارزش افزوده" htmlFor="m_vat_called" hint={vatCalled ? 'نرخ و مبلغ مالیات طبق اقلام صورتحساب ارسال می‌شود' : 'طبق جدول ۴۳ دستورالعمل V7.9، نرخ و مبلغ مالیات ارسالی صفر می‌شود'}>
          <select id="m_vat_called" value={vatCalled ? 'called' : 'not_called'} onChange={(e) => { changed(); setVATCalled(e.target.value === 'called'); }} className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
            <option value="called">فراخوان‌شده ارزش افزوده</option>
            <option value="not_called">فراخوان‌نشده ارزش افزوده</option>
          </select>
        </FormField>
        <div />
        <FormField label="شناسه‌ی یکتای حافظه‌ی مالیاتی" htmlFor="m_mem">
      <Input id="m_mem" dir="ltr" value={memoryId} onChange={(e) => { changed(); setMemoryId(e.target.value.toUpperCase()); }} maxLength={6} />
        </FormField>
        <FormField label="کد اقتصادی فروشنده" htmlFor="m_eco">
      <Input id="m_eco" dir="ltr" inputMode="numeric" value={economicCode} onChange={(e) => { changed(); setEconomicCode(e.target.value); }} maxLength={14} />
        </FormField>
        <div className="md:col-span-2">
          <FormField label="کلید خصوصی (PEM)" htmlFor="m_key"
        hint={s.key_configured ? `کلید ثبت شده است — اثرانگشت: ${s.key_fingerprint.slice(0, 16)}… (برای جایگزینی، کلید جدید را وارد کنید)` : 'کلید خصوصی RSA با طول ۲۰۴۸ بیت در قالب PEM'}>
      <textarea id="m_key" dir="ltr" autoComplete="off" spellCheck={false} value={key} disabled={removeKey} onChange={(e) => { changed(); setKey(e.target.value); }}
              placeholder={s.key_configured ? '•••• کلید ذخیره‌شده نمایش داده نمی‌شود ••••' : '-----BEGIN PRIVATE KEY-----'}
              className="min-h-28 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 font-mono text-xs" />
          </FormField>
      {s.key_configured && <label className="mt-2 flex items-center gap-2 text-xs text-[var(--danger)]"><input type="checkbox" checked={removeKey} onChange={(e) => { changed(); setRemoveKey(e.target.checked); if (e.target.checked) { setKey(''); setActive(false); } }} /> حذف کلید خصوصی ذخیره‌شده و غیرفعال‌کردن اتصال</label>}
        </div>
        <div className="md:col-span-2">
          <FormField label={`گواهی امضای X.509 (PEM${apiVersion === 'v2' ? '، الزامی برای API v2' : '، اختیاری در API v1'})`} htmlFor="m_cert" hint={s.certificate_configured ? 'گواهی ثبت شده است' : apiVersion === 'v2' ? 'گواهی امضای متعلق به همین حافظه/مودی؛ کلید عمومی به‌تنهایی کافی نیست' : 'در API v1 استفاده نمی‌شود؛ برای آماده‌سازی مهاجرت به v2 می‌توانید آن را ثبت کنید'}>
      <textarea id="m_cert" dir="ltr" spellCheck={false} value={cert} disabled={removeCert} onChange={(e) => { changed(); setCert(e.target.value); }}
              className="min-h-20 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2 font-mono text-xs" />
          </FormField>
      {s.certificate_configured && <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={removeCert} onChange={(e) => { changed(); setRemoveCert(e.target.checked); if (e.target.checked) setCert(''); }} /> حذف گواهی ذخیره‌شده</label>}
        </div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => { changed(); setActive(e.target.checked); }} /> اتصال فعال</label>
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <KeyRound size={13} /> اتصال رسمی: <Badge variant="warning" size="sm">{s.official_connection}</Badge>
        </div>
    {s.updated_at && <div className="md:col-span-2 text-xs text-[var(--text-tertiary)]">آخرین تغییر: {new Date(s.updated_at).toLocaleString('fa-IR')}</div>}
      </section>
      <div className="flex gap-2">
        <Button type="submit" variant="primary" iconStart={<Save size={15} />} loading={pending}>ذخیره</Button>
    <Button type="button" variant="secondary" iconStart={<PlugZap size={15} />} disabled={pending || dirty} onClick={runTest}>تست ارتباط تنظیمات ذخیره‌شده</Button>
      </div>
      {test && (
    <Alert variant={test.configuration_ok && test.official_ok ? 'success' : 'danger'}>
          <div className="space-y-1 text-sm">
            <div>تنظیمات محلی: <b>{test.configuration_ok ? 'کامل و کلید معتبر' : 'ناقص'}</b></div>
            {test.problems?.map((p) => <div key={p}>• {p}</div>)}
      <div>بررسی رسمی: <b>{test.official_ok ? 'موفق' : 'ناموفق'}</b> — {test.official}</div>
      <div className="text-xs">زمان تست: {new Date(test.tested_at).toLocaleString('fa-IR')}</div>
          </div>
        </Alert>
      )}
      </form>
  {audit.length > 0 && <section className="max-w-3xl rounded-xl border border-[var(--border-primary)] p-4">
    <h2 className="mb-3 text-sm font-semibold">تاریخچه تغییرات امنیتی</h2>
    <div className="space-y-2 text-xs">{audit.map((x) => <div key={x.id} className="flex flex-wrap justify-between gap-2 border-b border-[var(--border-primary)] pb-2 last:border-0">
      <span>{x.changed_fields.map((field) => AUDIT_LABEL[field] ?? field).join('، ')}</span><span className="text-[var(--text-tertiary)]">{new Date(x.created_at).toLocaleString('fa-IR')}</span>
    </div>)}</div>
  </section>}
    </div>
  );
}
