'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { MessageSquare, Trash2 } from 'lucide-react';
import { Alert, Button, Input } from '@/components/ui';
import { crmDeleteTenantAction, crmSetTenantSmsAction, crmTenantSmsAction } from './actions';
import type { TenantSMS } from './types';

const fa = (n: number) => n.toLocaleString('fa-IR');

/** پنل ادمین یک شرکت: منبع پیامک، و حذف کامل شرکت (با تأیید نام) */
export function TenantAdminPanel({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const router = useRouter();
  const [sms, setSms] = useState<TenantSMS | null>(null);
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { crmTenantSmsAction(tenantId).then((r) => (r.status === 'success' ? setSms(r.data) : setMsg({ kind: 'err', text: r.message }))); }, [tenantId]);

  const setSource = (source: TenantSMS['sms_source']) => start(async () => {
    const r = await crmSetTenantSmsAction(tenantId, source);
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
    setSms(r.data);
    setMsg({ kind: 'ok', text: source === 'platform' ? 'پیامک‌های این شرکت از خط ریکار ارسال می‌شود' : 'شرکت می‌تواند provider پیامک خودش را تنظیم کند' });
  });
  const remove = () => start(async () => {
    const r = await crmDeleteTenantAction(tenantId, confirm);
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
    router.push('/platform-admin/tenants');
    router.refresh();
  });

  return (
    <div className="space-y-4">
      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-5">
        <h2 className="flex items-center gap-2 font-semibold"><MessageSquare size={16} /> پیامک این شرکت</h2>
        {sms && (
          <>
            <div role="radiogroup" className="flex flex-col gap-2 text-sm">
              <label className="flex items-start gap-2">
                <input type="radio" name="sms_source" checked={sms.sms_source === 'platform'} disabled={pending} onChange={() => setSource('platform')} />
                <span><b>از طرف ریکار</b> — با خط و حساب پیامک ریکار؛ شرکت فقط ارسال را روشن یا خاموش می‌کند.</span>
              </label>
              <label className="flex items-start gap-2">
                <input type="radio" name="sms_source" checked={sms.sms_source === 'own'} disabled={pending} onChange={() => setSource('own')} />
                <span><b>provider خود شرکت</b> — شرکت به تنظیمات سرویس پیامک (کلید و خط) دسترسی دارد و با حساب خودش ارسال می‌کند.</span>
              </label>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">۳۰ روز اخیر: {fa(sms.sent_30d)} پیامک موفق، {fa(sms.failed_30d)} ناموفق.</p>
          </>
        )}
      </section>
      <section className="space-y-3 rounded-xl border border-[var(--danger)]/40 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-[var(--danger)]"><Trash2 size={16} /> حذف شرکت</h2>
        <p className="text-sm text-[var(--text-secondary)]">شرکت و <b>تمام</b> داده‌هایش (اسناد، انبار، طرف حساب‌ها، کاربران عضو آن) برای همیشه حذف می‌شود. برای تأیید، نام شرکت را دقیقاً وارد کنید: <b>{tenantName}</b></p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-72"><Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={tenantName} aria-label="تأیید نام شرکت" /></div>
          <Button type="button" variant="danger" iconStart={<Trash2 size={14} />} loading={pending} disabled={confirm.trim() !== tenantName.trim()} onClick={remove}>حذف قطعی شرکت</Button>
        </div>
      </section>
    </div>
  );
}
