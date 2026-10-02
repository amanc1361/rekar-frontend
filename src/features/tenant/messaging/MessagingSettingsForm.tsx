'use client';

import { useState, useTransition } from 'react';
import { CalendarClock, Mail, MessageSquare, Save, Send } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { saveMessagingAction, testEmailAction, testSmsAction, type MessagingInput, type MessagingSettings } from './actions';

const PROVIDERS: { id: string; title: string; secret: string; needsUser?: boolean }[] = [
  { id: 'smsir', title: 'SMS.ir', secret: 'کلید API' },
  { id: 'kavenegar', title: 'کاوه‌نگار', secret: 'کلید API' },
  { id: 'melipayamak', title: 'ملی‌پیامک', secret: 'رمز پنل', needsUser: true },
];
const MODES: { id: MessagingSettings['activity_mode']; title: string; hint: string }[] = [
  { id: 'off', title: 'ارسال نشود', hint: '' },
  { id: 'per_transaction', title: 'با هر گردش', hint: 'چند دقیقه پس از ثبت هر سند روی حساب طرف حساب' },
  { id: 'daily', title: 'خلاصه‌ی روزانه', hint: 'گردش همان روز، در ساعت تعیین‌شده' },
  { id: 'weekly', title: 'خلاصه‌ی هفتگی', hint: 'گردش هفت روز اخیر، در روز و ساعت تعیین‌شده' },
  { id: 'monthly', title: 'خلاصه‌ی ماهانه', hint: 'یکم هر ماه، گردش ماه قبل (تقویم شمسی)' },
];
const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
const fa = (n: number) => n.toLocaleString('fa-IR', { minimumIntegerDigits: 2 });
const selectCls = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm';

/**
 * پیامک و ایمیل با provider خود شرکت. کلید و رمز فقط‌نوشتنی‌اند: سرور فقط
 * «تنظیم شده» را برمی‌گرداند؛ خالی گذاشتن یعنی مقدار قبلی بماند.
 */
export function MessagingSettingsForm({ tenantId, initial }: { tenantId: string; initial: MessagingSettings }) {
  const [s, setS] = useState<MessagingSettings>(initial);
  const [smsSecret, setSmsSecret] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [testMobile, setTestMobile] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof MessagingSettings>(k: K, v: MessagingSettings[K]) => setS((p) => ({ ...p, [k]: v }));
  const provider = PROVIDERS.find((p) => p.id === s.sms_provider);
  const platform = s.sms_source === 'platform';

  const save = (extra: Partial<MessagingInput> = {}) => start(async () => {
    setMsg(null);
    const { sms_secret_set: _a, smtp_password_set: _b, sms_source: _c, ...rest } = s;
    const r = await saveMessagingAction(tenantId, { ...rest, sms_secret: smsSecret || undefined, smtp_password: smtpPass || undefined, ...extra });
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
    setS(r.data); setSmsSecret(''); setSmtpPass('');
    setMsg({ kind: 'ok', text: 'تنظیمات ذخیره شد' });
  });
  const test = (kind: 'sms' | 'email') => start(async () => {
    setMsg(null);
    const r = kind === 'sms' ? await testSmsAction(tenantId, testMobile) : await testEmailAction(tenantId, testEmail);
    setMsg(r.status === 'error' ? { kind: 'err', text: r.message } : { kind: 'ok', text: kind === 'sms' ? 'پیامک آزمایشی ارسال شد' : 'ایمیل آزمایشی ارسال شد' });
  });

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}>
      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}

      <section className="space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold"><MessageSquare size={16} /> پیامک</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.sms_enabled} onChange={(e) => set('sms_enabled', e.target.checked)} /> فعال</label>
        </div>
        {platform
          ? <Alert variant="info">پیامک‌های شرکت شما از طرف ریکار (خط و حساب پیامک ریکار) ارسال می‌شود؛ تنظیم سرویس پیامک لازم نیست. برای ارسال با سرویس پیامک خودتان با پشتیبانی ریکار تماس بگیرید.</Alert>
          : <p className="text-xs text-[var(--text-tertiary)]">پیامک‌های شرکت با حساب و اعتبار پنل پیامک خود شما ارسال می‌شود.</p>}
        {!platform && <div className="grid gap-4 md:grid-cols-2">
          <FormField label="سرویس پیامک" htmlFor="m_prov">
            <select id="m_prov" className={selectCls} value={s.sms_provider} onChange={(e) => set('sms_provider', e.target.value)}>
              <option value="">— انتخاب کنید —</option>
              {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </FormField>
          <FormField label="شماره‌ی خط ارسال" htmlFor="m_sender">
            <Input id="m_sender" dir="ltr" value={s.sms_sender} onChange={(e) => set('sms_sender', e.target.value)} placeholder="مثلاً 30004505000000" />
          </FormField>
          {provider?.needsUser && (
            <FormField label="نام کاربری پنل" htmlFor="m_user">
              <Input id="m_user" dir="ltr" value={s.sms_username} onChange={(e) => set('sms_username', e.target.value)} />
            </FormField>
          )}
          {provider && (
            <FormField label={provider.secret} htmlFor="m_secret" hint={s.sms_secret_set ? 'تنظیم شده است؛ فقط برای تغییر وارد کنید' : undefined}>
              <Input id="m_secret" type="password" dir="ltr" autoComplete="new-password" value={smsSecret}
                onChange={(e) => setSmsSecret(e.target.value)} placeholder={s.sms_secret_set ? '••••••••' : ''} />
            </FormField>
          )}
        </div>}
        <div className="flex flex-wrap items-end gap-2 border-t border-[var(--border-primary)] pt-4">
          <div className="w-56"><FormField label="موبایل آزمایشی" htmlFor="m_tm"><Input id="m_tm" dir="ltr" value={testMobile} onChange={(e) => setTestMobile(e.target.value)} placeholder="09121234567" /></FormField></div>
          <Button type="button" variant="secondary" iconStart={<Send size={14} />} disabled={pending || (!platform && !s.sms_secret_set) || !testMobile} onClick={() => test('sms')}>ارسال پیامک آزمایشی</Button>
          {!platform && !s.sms_secret_set && <span className="text-xs text-[var(--text-tertiary)]">ابتدا تنظیمات را ذخیره کنید</span>}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold"><Mail size={16} /> ایمیل (SMTP)</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.email_enabled} onChange={(e) => set('email_enabled', e.target.checked)} /> فعال</label>
        </div>
        <p className="text-xs text-[var(--text-tertiary)]">مشخصات SMTP سرویس ایمیل شرکت (مثلاً ایمیل سازمانی، Gmail یا Zoho).</p>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="سرور SMTP" htmlFor="e_host"><Input id="e_host" dir="ltr" value={s.smtp_host} onChange={(e) => set('smtp_host', e.target.value)} placeholder="smtp.example.com" /></FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="پورت" htmlFor="e_port">
              <select id="e_port" className={selectCls} value={s.smtp_port || ''} onChange={(e) => set('smtp_port', Number(e.target.value))}>
                <option value="">—</option>{[587, 465, 25, 2525].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </FormField>
            <FormField label="امنیت" htmlFor="e_sec">
              <select id="e_sec" className={selectCls} value={s.smtp_security} onChange={(e) => set('smtp_security', e.target.value)}>
                <option value="">—</option><option value="starttls">STARTTLS</option><option value="tls">TLS</option><option value="none">بدون رمزنگاری</option>
              </select>
            </FormField>
          </div>
          <FormField label="نام کاربری" htmlFor="e_user"><Input id="e_user" dir="ltr" value={s.smtp_username} onChange={(e) => set('smtp_username', e.target.value)} /></FormField>
          <FormField label="رمز" htmlFor="e_pass" hint={s.smtp_password_set ? 'تنظیم شده است؛ فقط برای تغییر وارد کنید' : undefined}>
            <Input id="e_pass" type="password" dir="ltr" autoComplete="new-password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder={s.smtp_password_set ? '••••••••' : ''} />
          </FormField>
          <FormField label="نشانی فرستنده" htmlFor="e_from"><Input id="e_from" dir="ltr" value={s.email_from} onChange={(e) => set('email_from', e.target.value)} placeholder="info@example.com" /></FormField>
          <FormField label="نام فرستنده" htmlFor="e_name"><Input id="e_name" value={s.email_from_name} onChange={(e) => set('email_from_name', e.target.value)} /></FormField>
        </div>
        <div className="flex flex-wrap items-end gap-2 border-t border-[var(--border-primary)] pt-4">
          <div className="w-64"><FormField label="ایمیل آزمایشی" htmlFor="e_tm"><Input id="e_tm" dir="ltr" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="you@example.com" /></FormField></div>
          <Button type="button" variant="secondary" iconStart={<Send size={14} />} disabled={pending || !initial.smtp_host && !s.smtp_host || !testEmail} onClick={() => test('email')}>ارسال ایمیل آزمایشی</Button>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--border-primary)] p-5">
        <h2 className="flex items-center gap-2 font-semibold"><CalendarClock size={16} /> ارسال گردش حساب به طرف حساب‌ها</h2>
        <p className="text-xs text-[var(--text-tertiary)]">
          فقط برای طرف حساب‌های «خریدار / فروشنده» که در فرم طرف حساب، ارسال با پیامک یا ایمیل را فعال کرده‌اند؛ با همان کانالی که در بالا فعال است.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <FormField label="زمان ارسال" htmlFor="a_mode">
            <select id="a_mode" className={selectCls} value={s.activity_mode} onChange={(e) => set('activity_mode', e.target.value as MessagingSettings['activity_mode'])}>
              {MODES.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </FormField>
          {(s.activity_mode === 'daily' || s.activity_mode === 'weekly' || s.activity_mode === 'monthly') && (
            <FormField label="ساعت ارسال" htmlFor="a_hour">
              <select id="a_hour" className={selectCls} value={s.activity_hour} onChange={(e) => set('activity_hour', Number(e.target.value))}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{fa(h)}:۰۰</option>)}
              </select>
            </FormField>
          )}
          {s.activity_mode === 'weekly' && (
            <FormField label="روز هفته" htmlFor="a_day">
              <select id="a_day" className={selectCls} value={s.activity_weekday} onChange={(e) => set('activity_weekday', Number(e.target.value))}>
                {WEEKDAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </FormField>
          )}
        </div>
        {MODES.find((m) => m.id === s.activity_mode)?.hint && <p className="text-xs text-[var(--text-secondary)]">{MODES.find((m) => m.id === s.activity_mode)?.hint}.</p>}
        {s.activity_mode !== 'off' && !s.sms_enabled && !s.email_enabled && (
          <Alert variant="warning">پیامک یا ایمیل را فعال کنید؛ بدون کانال فعال چیزی ارسال نمی‌شود.</Alert>
        )}
      </section>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" iconStart={<Save size={15} />} loading={pending}>ذخیره</Button>
      </div>
    </form>
  );
}
