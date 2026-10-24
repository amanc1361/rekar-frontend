'use client';

import { useEffect, useState, useTransition } from 'react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate } from '@/lib/utils';
import { moduleSubscriptionsAction, manualSubscriptionAction, cancelSubscriptionAction } from '../actions';
import type { ModuleSubscription } from '../types';

// Expiry is an exclusive instant; display the last covered day in Tehran, including old midday expiries.
export function subscriptionLastDay(expiry: string | null): string {
  if (!expiry) return '';
  const date = new Date(new Date(expiry).getTime() - 1);
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const value = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function SubscriptionManager({ tenantId, refreshKey = 0, onChanged, onLoaded }: {
  tenantId: string; refreshKey?: number; onChanged?: () => void; onLoaded?: (items: ModuleSubscription[]) => void;
}) {
  const [items, setItems] = useState<ModuleSubscription[]>([]);
  const [dates, setDates] = useState<Record<string, string>>({});
  const [endDate, setEndDate] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [version, setVersion] = useState(0);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    setLoadError(false);
    moduleSubscriptionsAction(tenantId).then((r) => {
      if (!alive) return;
      if (r.status === 'error') { setLoadError(true); setMsg({ type: 'error', text: r.message }); return; }
      setItems(r.data);
      onLoaded?.(r.data);
      setDates(Object.fromEntries(r.data.map((m) => [m.module_code, subscriptionLastDay(m.expires_at)])));
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [tenantId, refreshKey, version, onLoaded]);

  const editable = items.filter((m) => m.is_active && !m.cancelled_at);
  const finish = (r: { status: string; message?: string }, text: string) => {
    if (r.status !== 'success') { setMsg({ type: 'error', text: r.message ?? 'خطا' }); return; }
    setMsg({ type: 'success', text });
    setVersion((v) => v + 1);
    onChanged?.();
  };
  async function save(date: string, code?: string) {
    if (!date) { setMsg({ type: 'error', text: 'تاریخ پایان را انتخاب کنید' }); return; }
    const module = code ? items.find((m) => m.module_code === code) : undefined;
    const reactivating = module && (!module.is_active || !!module.cancelled_at);
    const target = module?.module_name ?? 'تمام اشتراک‌های قابل تغییر این شرکت';
    const confirmation = reactivating
      ? `${target} تا پایان ${formatDate(date)} دوباره فعال شود؟ تنظیمات دسترسی حفظ می‌شوند.`
      : `تاریخ پایان ${target} به ${formatDate(date)} تغییر کند؟ این تاریخ می‌تواند مدت اعتبار را افزایش یا کاهش دهد.`;
    if (!await confirmAction(confirmation)) return;
    start(async () => finish(await manualSubscriptionAction(tenantId, date, code ? [code] : undefined), reactivating ? 'ماژول دوباره فعال شد؛ تنظیمات دسترسی حفظ شدند' : 'تاریخ پایان ذخیره شد؛ تنظیمات دسترسی حفظ شدند'));
  }
  async function cancel(code?: string) {
    const target = code ? items.find((m) => m.module_code === code)?.module_name : 'تمام اشتراک‌های این شرکت';
    if (!await confirmAction(`${target} لغو شود؟ برای فعال‌سازی دوباره می‌توانید تاریخ پایان را در ردیف ماژول انتخاب کنید.`)) return;
    start(async () => finish(await cancelSubscriptionAction(tenantId, 'لغو توسط مدیر پلتفرم', code ? [code] : undefined), 'اشتراک لغو شد'));
  }

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <h2 className="text-sm font-semibold">تمدید، کاهش مدت، لغو و فعال‌سازی دوباره اشتراک</h2>
      <p className="text-sm text-[var(--text-secondary)]">تاریخ انتخابی تا پایان همان روز معتبر است. تغییر تاریخ تنظیمات ماژول‌ها و زیرمجموعه‌ها را حفظ می‌کند. برای فعال‌سازی ماژول لغوشده، تاریخ پایان امروز یا بعد از آن را در ردیف همان ماژول انتخاب کنید و «فعال‌سازی دوباره» را بزنید.</p>
      {msg && <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>}
      {loadError ? <Button onClick={() => setVersion((v) => v + 1)}>تلاش دوباره</Button> : !loaded ? <p className="text-sm">در حال دریافت وضعیت اشتراک…</p> : <>
        {editable.length > 0 && <div className="flex flex-wrap items-end gap-3 rounded-lg bg-[var(--bg-secondary)] p-3">
          <div className="w-56"><label htmlFor="company-subscription-end" className="mb-1 block text-xs">پایان اشتراک‌های موجود شرکت</label>
            <JalaliDateInput id="company-subscription-end" value={endDate} onChange={setEndDate} disabled={pending} /></div>
          <Button disabled={pending || !endDate} onClick={() => save(endDate)}>ذخیره تاریخ شرکت</Button>
          <Button variant="ghost" disabled={pending} onClick={() => cancel()}>لغو همه اشتراک‌ها</Button>
        </div>}
        {items.length === 0 && <p className="text-sm">اشتراکی ثبت نشده است. ماژول‌های موردنیاز را در بخش اعطای ماژول انتخاب کنید.</p>}
        <div className="space-y-3">{items.map((m) => {
          const canEdit = m.is_active && !m.cancelled_at;
          const status = !canEdit ? 'لغوشده / غیرفعال' : m.expires_at && new Date(m.expires_at).getTime() <= Date.now() ? 'منقضی' : m.is_trial ? 'آزمایشی' : 'فعال';
          return <div key={m.module_code} className="flex flex-wrap items-end gap-3 border-b border-[var(--border-primary)] pb-3">
            <div className="min-w-36 flex-1"><p className="text-sm font-medium">{m.module_name}</p><p className="text-xs text-[var(--text-secondary)]">{status} · پایان: {m.expires_at ? formatDate(subscriptionLastDay(m.expires_at)) : 'بدون انقضا'}</p></div>
            <>
              <div className="w-48"><label htmlFor={`subscription-end-${m.module_code}`} className="mb-1 block text-xs">تاریخ پایان {m.module_name}</label>
                <JalaliDateInput id={`subscription-end-${m.module_code}`} value={dates[m.module_code] ?? ''} onChange={(v) => setDates((d) => ({ ...d, [m.module_code]: v }))} disabled={pending} /></div>
              <Button disabled={pending || !dates[m.module_code]} onClick={() => save(dates[m.module_code], m.module_code)}>{canEdit ? 'ذخیره تاریخ' : 'فعال‌سازی دوباره'}</Button>
              {canEdit && <Button variant="ghost" disabled={pending} onClick={() => cancel(m.module_code)}>لغو اشتراک ماژول</Button>}
            </>
          </div>;
        })}</div>
      </>}
    </section>
  );
}
