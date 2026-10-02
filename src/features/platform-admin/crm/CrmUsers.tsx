'use client';

import { useEffect, useState, useTransition } from 'react';
import { ArrowDownUp, Download, Search, Trash2 } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { crmDeleteUserAction, crmExportAction, crmUsersAction } from './actions';
import type { CrmFilter, CrmUser } from './types';
import { SUB_LABEL } from './types';

const fa = (n: number) => n.toLocaleString('fa-IR');
const date = (s: string | null) => (s ? new Date(s).toLocaleDateString('fa-IR') : '—');
const sel = 'h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';

const LOGIN = [['', 'آخرین ورود: همه'], ['active_7', 'فعال در ۷ روز اخیر'], ['active_30', 'فعال در ۳۰ روز اخیر'],
  ['inactive_30', 'بدون ورود در ۳۰ روز اخیر'], ['inactive_90', 'بدون ورود در ۹۰ روز اخیر'], ['never', 'هرگز وارد نشده']];
const SUBS = [['', 'اشتراک: همه'], ['active', 'فعال'], ['trial', 'آزمایشی'], ['expiring_7', 'انقضا تا ۷ روز'], ['expiring_30', 'انقضا تا ۳۰ روز'],
  ['expired', 'منقضی'], ['lifetime', 'دائمی'], ['none', 'بدون اشتراک'], ['paid', 'پرداخت داشته'], ['never_paid', 'هرگز پرداخت نکرده']];
const SORTS: [string, string][] = [['created', 'تاریخ ثبت‌نام'], ['last_login', 'آخرین ورود'], ['days_left', 'روز باقی‌مانده'], ['next_expiry', 'نزدیک‌ترین انقضا'], ['companies', 'تعداد شرکت'], ['name', 'نام']];
const statusCls: Record<CrmUser['subscription_status'], string> = {
  active: 'text-[var(--success)]', trial: 'text-[var(--color-brand-600)]', expired: 'text-[var(--danger)]', lifetime: 'text-[var(--success)] font-medium', none: 'text-[var(--text-tertiary)]',
};

/** کاربران برای مدیریت و بازاریابی: فیلتر، مرتب‌سازی، خروجی و حذف */
export function CrmUsers() {
  const [f, setF] = useState<CrmFilter>({ sort: 'created', dir: 'desc', page: 1 });
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<CrmUser[]>([]);
  const [total, setTotal] = useState(0);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<CrmFilter>) => setF((p) => ({ ...p, ...patch, page: patch.page ?? 1 }));

  useEffect(() => { const t = setTimeout(() => set({ q }), 300); return () => clearTimeout(t); }, [q]);
  const load = () => start(async () => {
    const r = await crmUsersAction(f);
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
    setRows(r.data.data); setTotal(r.data.total);
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [f]);

  const sortBy = (s: string) => set({ sort: s, dir: f.sort === s && f.dir === 'desc' ? 'asc' : 'desc' });
  const exportCsv = () => start(async () => {
    const r = await crmExportAction(f);
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
    const url = URL.createObjectURL(new Blob([r.data], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: `rekar-users-${new Date().toISOString().slice(0, 10)}.csv` }).click();
    URL.revokeObjectURL(url);
  });
  const remove = async (u: CrmUser) => {
    if (!await confirmAction(`کاربر «${u.full_name}» (${u.phone}) حذف شود؟\nاگر سابقه‌ی ثبت داشته باشد، ناشناس و غیرفعال می‌شود و موبایلش آزاد می‌شود.`, { danger: true })) return;
    start(async () => {
      let r = await crmDeleteUserAction(u.id, false);
      if (r.status === 'error' && r.message.includes('مالک شرکت')) {
        if (!await confirmAction(`${r.message}\n\nکاربر همراه همه‌ی شرکت‌هایش (و تمام داده‌هایشان) حذف شود؟ این کار برگشت‌پذیر نیست.`, { danger: true, confirmLabel: 'حذف همراه شرکت‌ها' })) return;
        r = await crmDeleteUserAction(u.id, true);
      }
      if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
      setMsg({ kind: 'ok', text: r.data.mode === 'deleted' ? 'کاربر حذف شد' : 'کاربر سابقه‌ی ثبت داشت؛ ناشناس و غیرفعال شد'
        + (r.data.deleted_companies.length ? ` — شرکت‌های حذف‌شده: ${r.data.deleted_companies.join('، ')}` : '') });
      load();
    });
  };
  const pages = Math.max(1, Math.ceil(total / 50));
  const Th = ({ id, children }: { id?: string; children: React.ReactNode }) => (
    <th className="px-3 py-2 text-start font-medium">
      {id ? <button type="button" onClick={() => sortBy(id)} className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]">
        {children}{f.sort === id && <ArrowDownUp size={11} className={f.dir === 'asc' ? 'rotate-180' : ''} />}</button> : children}
    </th>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ps-9 pe-3 text-sm"
            placeholder="نام، موبایل، ایمیل یا نام شرکت" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={sel} value={f.login ?? ''} onChange={(e) => set({ login: e.target.value })} aria-label="آخرین ورود">
          {LOGIN.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className={sel} value={f.subscription ?? ''} onChange={(e) => set({ subscription: e.target.value })} aria-label="اشتراک">
          {SUBS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className={sel} value={f.has_company ?? ''} onChange={(e) => set({ has_company: e.target.value })} aria-label="شرکت">
          <option value="">شرکت: همه</option><option value="yes">دارای شرکت</option><option value="no">بدون شرکت</option>
        </select>
        <label className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">ثبت‌نام از
          <input type="date" className={sel} value={f.created_from ?? ''} onChange={(e) => set({ created_from: e.target.value || undefined })} /></label>
        <label className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">تا
          <input type="date" className={sel} value={f.created_to ?? ''} onChange={(e) => set({ created_to: e.target.value || undefined })} /></label>
        <select className={sel} value={f.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="مرتب‌سازی">
          {SORTS.map(([v, l]) => <option key={v} value={v}>مرتب: {l}</option>)}
        </select>
        <Button type="button" variant="ghost" size="sm" onClick={() => set({ dir: f.dir === 'asc' ? 'desc' : 'asc' })}>{f.dir === 'asc' ? 'صعودی' : 'نزولی'}</Button>
        <Button type="button" variant="secondary" size="sm" iconStart={<Download size={14} />} disabled={pending} onClick={exportCsv}>خروجی اکسل (CSV)</Button>
      </div>
      <p className="text-sm text-[var(--text-secondary)]">{fa(total)} کاربر با این فیلترها</p>
      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
        <table className="w-full min-w-[1000px] text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            <tr>
              <Th id="name">نام</Th><Th>موبایل</Th><Th id="companies">شرکت‌ها</Th><Th id="created">ثبت‌نام</Th><Th id="last_login">آخرین ورود</Th>
              <Th>اشتراک</Th><Th id="next_expiry">نزدیک‌ترین انقضا</Th><Th id="days_left">روز باقی‌مانده</Th><Th>پرداخت</Th><Th>{''}</Th>
            </tr>
          </thead>
          <tbody className={pending ? 'opacity-60' : ''}>
            {rows.length === 0 && <tr><td colSpan={10} className="px-3 py-10 text-center text-[var(--text-tertiary)]">کاربری یافت نشد</td></tr>}
            {rows.map((u) => (
              <tr key={u.id} className="border-t border-[var(--border-primary)]">
                <td className="px-3 py-2">{u.full_name}{!u.is_active && <span className="ms-1 text-xs text-[var(--danger)]">(غیرفعال)</span>}</td>
                <td className="px-3 py-2" dir="ltr">{u.phone}</td>
                <td className="px-3 py-2 text-xs">{u.owned_companies ? u.companies.join('، ') + (u.owned_companies > u.companies.length ? ` و ${fa(u.owned_companies - u.companies.length)} دیگر` : '') : '—'}</td>
                <td className="px-3 py-2">{date(u.created_at)}</td>
                <td className="px-3 py-2">{u.last_login_at ? <>{date(u.last_login_at)} <span className="text-xs text-[var(--text-tertiary)]">({fa(u.days_since_login ?? 0)} روز پیش)</span></> : <span className="text-[var(--text-tertiary)]">هرگز</span>}</td>
                <td className={`px-3 py-2 ${statusCls[u.subscription_status]}`}>{SUB_LABEL[u.subscription_status]}</td>
                <td className="px-3 py-2">{date(u.next_expiry_at)}</td>
                <td className="px-3 py-2 tabular-nums">{u.subscription_status === 'lifetime' ? '∞' : u.days_left != null ? fa(u.days_left) : '—'}</td>
                <td className="px-3 py-2">{u.has_paid ? 'بله' : 'خیر'}</td>
                <td className="px-1 py-2">
                  <button type="button" aria-label="حذف کاربر" disabled={pending} onClick={() => remove(u)}
                    className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Button type="button" variant="ghost" size="sm" disabled={(f.page ?? 1) <= 1} onClick={() => set({ page: (f.page ?? 1) - 1 })}>قبلی</Button>
          <span>{fa(f.page ?? 1)} از {fa(pages)}</span>
          <Button type="button" variant="ghost" size="sm" disabled={(f.page ?? 1) >= pages} onClick={() => set({ page: (f.page ?? 1) + 1 })}>بعدی</Button>
        </div>
      )}
    </div>
  );
}
