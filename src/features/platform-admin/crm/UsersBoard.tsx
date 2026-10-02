'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import {
  AlarmClock, BadgeCheck, Building2, CircleOff, Clock3, CreditCard, FlaskConical, Trash2, UserCheck, Users, UserX,
  type LucideIcon,
} from 'lucide-react';
import { Alert, Avatar, Badge } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import type { ListParams } from '@/lib/list/params';
import { formatDate, formatRelative } from '@/lib/utils/format';
import { crmDeleteUserAction, crmSummaryAction, crmUsersAction } from './actions';
import type { CrmUser, SegmentCount } from './types';
import { SUB_LABEL } from './types';

const fa = (n: number) => n.toLocaleString('fa-IR');

const SEGMENTS: { key: string; label: string; hint: string; icon: LucideIcon; tone: string }[] = [
  { key: 'all', label: 'همه‌ی کاربران', hint: 'کل ثبت‌نام‌ها', icon: Users, tone: 'text-[var(--text-primary)]' },
  { key: 'active_7', label: 'فعال این هفته', hint: 'ورود در ۷ روز اخیر', icon: UserCheck, tone: 'text-[var(--success)]' },
  { key: 'inactive_30', label: 'دور از برنامه', hint: 'بی‌ورود در ۳۰ روز اخیر', icon: Clock3, tone: 'text-[var(--warning)]' },
  { key: 'never_login', label: 'هرگز وارد نشده', hint: 'ثبت‌نام بدون ورود', icon: UserX, tone: 'text-[var(--text-secondary)]' },
  { key: 'expiring_7', label: 'در آستانه‌ی انقضا', hint: 'تمدید تا ۷ روز آینده', icon: AlarmClock, tone: 'text-[var(--danger)]' },
  { key: 'expired', label: 'منقضی‌شده', hint: 'اشتراک تمام‌شده', icon: CircleOff, tone: 'text-[var(--danger)]' },
  { key: 'trial', label: 'در دوره‌ی آزمایشی', hint: 'هنوز خریدی نکرده', icon: FlaskConical, tone: 'text-[var(--color-brand-600)]' },
  { key: 'never_paid', label: 'بدون پرداخت', hint: 'هرگز خرید نکرده', icon: CreditCard, tone: 'text-[var(--text-secondary)]' },
  { key: 'no_company', label: 'بدون شرکت', hint: 'ثبت‌نام ناتمام', icon: Building2, tone: 'text-[var(--text-secondary)]' },
];

const SUB_BADGE: Record<CrmUser['subscription_status'], 'success' | 'info' | 'danger' | 'brand' | 'default'> = {
  active: 'success', trial: 'info', expired: 'danger', lifetime: 'brand', none: 'default',
};

const yesNo = [{ value: 'yes', label: 'بله' }, { value: 'no', label: 'خیر' }];

/** کاربران پلتفرم: بخش‌های بازاریابی + فهرست مشترک (مرتب‌سازی و فیلتر هر ستون، چاپ و اکسل) */
export function UsersBoard() {
  const [segment, setSegment] = useState('all');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [refresh, setRefresh] = useState(0);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    crmSummaryAction().then((r) => r.status === 'success' && setCounts(Object.fromEntries(r.data.map((x: SegmentCount) => [x.key, x.count]))));
  }, [refresh]);
  const fetchPage = useCallback((p: ListParams) => crmUsersAction(p, segment), [segment]);

  const remove = async (u: CrmUser) => {
    if (!await confirmAction(`کاربر «${u.full_name}» (${u.phone}) حذف شود؟\nاگر سابقه‌ی ثبت داشته باشد، ناشناس و غیرفعال می‌شود و موبایلش آزاد می‌شود.`, { danger: true })) return;
    start(async () => {
      let r = await crmDeleteUserAction(u.id, false);
      if (r.status === 'error' && r.message.includes('مالک شرکت')) {
        if (!await confirmAction(`${r.message}\n\nکاربر همراه همه‌ی شرکت‌هایش (و تمام داده‌هایشان) حذف شود؟ این کار برگشت‌پذیر نیست.`, { danger: true, confirmLabel: 'حذف همراه شرکت‌ها' })) return;
        r = await crmDeleteUserAction(u.id, true);
      }
      if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
      setMsg({ kind: 'ok', text: (r.data.mode === 'deleted' ? 'کاربر حذف شد' : 'کاربر سابقه‌ی ثبت داشت؛ ناشناس و غیرفعال شد')
        + (r.data.deleted_companies.length ? ` — شرکت‌های حذف‌شده: ${r.data.deleted_companies.join('، ')}` : '') });
      setRefresh((n) => n + 1);
    });
  };

  const columns: ServerColumn<CrmUser>[] = [
    {
      key: 'full_name', header: 'کاربر', width: '15rem',
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.full_name} size={34} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <span className="truncate">{u.full_name}</span>
              {u.is_verified && <BadgeCheck size={14} className="shrink-0 text-[var(--color-brand-500)]" aria-label="تأییدشده" />}
              {!u.is_active && <Badge variant="danger" size="sm">غیرفعال</Badge>}
            </div>
            <div className="text-xs text-[var(--text-tertiary)]" dir="ltr">{u.phone}{u.email ? ` · ${u.email}` : ''}</div>
          </div>
        </div>
      ),
      value: (u) => u.full_name,
    },
    { key: 'phone', header: 'موبایل', width: '8rem', render: (u) => <span dir="ltr">{u.phone}</span> },
    {
      key: 'companies', header: 'شرکت‌ها', width: '11rem',
      render: (u) => u.owned_companies
        ? <span className="text-sm">{u.companies.join('، ')}{u.owned_companies > u.companies.length && <span className="text-[var(--text-tertiary)]"> +{fa(u.owned_companies - u.companies.length)}</span>}</span>
        : <span className="text-[var(--text-tertiary)]">—</span>,
      value: (u) => u.companies.join('، '),
    },
    { key: 'owned_companies', header: 'تعداد شرکت', kind: 'number', align: 'center', width: '6rem', render: (u) => fa(u.owned_companies) },
    { key: 'created_at', header: 'ثبت‌نام', kind: 'date', width: '8rem', render: (u) => formatDate(u.created_at), value: (u) => formatDate(u.created_at) },
    {
      key: 'last_login_at', header: 'آخرین ورود', kind: 'date', width: '9rem',
      render: (u) => u.last_login_at
        ? <div><div>{formatDate(u.last_login_at)}</div><div className="text-xs text-[var(--text-tertiary)]">{formatRelative(u.last_login_at)}</div></div>
        : <span className="text-[var(--text-tertiary)]">هرگز</span>,
      value: (u) => (u.last_login_at ? formatDate(u.last_login_at) : 'هرگز'),
    },
    { key: 'days_since_login', header: 'روز از آخرین ورود', kind: 'number', align: 'center', width: '7rem', render: (u) => (u.days_since_login == null ? '—' : fa(u.days_since_login)) },
    {
      key: 'subscription', header: 'اشتراک', kind: 'enum', width: '7rem',
      options: (Object.keys(SUB_LABEL) as CrmUser['subscription_status'][]).map((k) => ({ value: k, label: SUB_LABEL[k] })),
      render: (u) => <Badge variant={SUB_BADGE[u.subscription_status]} size="sm">{SUB_LABEL[u.subscription_status]}</Badge>,
      value: (u) => SUB_LABEL[u.subscription_status],
    },
    {
      key: 'next_expiry_at', header: 'نزدیک‌ترین انقضا', kind: 'date', width: '8rem',
      render: (u) => (u.next_expiry_at ? formatDate(u.next_expiry_at) : '—'), value: (u) => (u.next_expiry_at ? formatDate(u.next_expiry_at) : ''),
    },
    {
      key: 'days_left', header: 'روز باقی‌مانده', kind: 'number', align: 'center', width: '7rem',
      render: (u) => u.subscription_status === 'lifetime' ? <Badge variant="brand" size="sm">دائمی</Badge>
        : u.days_left == null ? '—'
        : <Badge variant={u.days_left <= 7 ? 'danger' : u.days_left <= 30 ? 'warning' : 'success'} size="sm">{fa(u.days_left)} روز</Badge>,
      value: (u) => (u.subscription_status === 'lifetime' ? 'دائمی' : u.days_left ?? ''),
    },
    { key: 'has_paid', header: 'پرداخت', kind: 'enum', options: yesNo, align: 'center', width: '6rem', render: (u) => (u.has_paid ? 'بله' : 'خیر'), value: (u) => (u.has_paid ? 'بله' : 'خیر') },
    { key: 'is_active', header: 'وضعیت حساب', kind: 'enum', options: [{ value: 'yes', label: 'فعال' }, { value: 'no', label: 'غیرفعال' }], width: '7rem',
      render: (u) => (u.is_active ? 'فعال' : <span className="text-[var(--danger)]">غیرفعال</span>), value: (u) => (u.is_active ? 'فعال' : 'غیرفعال') },
    {
      key: 'actions', header: '', sortable: false, filterable: false, width: '3rem',
      render: (u) => (
        <button type="button" aria-label="حذف کاربر" title="حذف کاربر" disabled={pending} onClick={() => remove(u)}
          className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] transition hover:bg-[var(--danger)]/10 hover:text-[var(--danger)]">
          <Trash2 size={15} />
        </button>
      ),
      value: () => '',
    },
  ];

  const active = SEGMENTS.find((s) => s.key === segment)!;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-9">
        {SEGMENTS.map((s) => {
          const on = s.key === segment;
          return (
            <button key={s.key} type="button" aria-pressed={on} onClick={() => setSegment(s.key)}
              className={`group rounded-xl border p-3.5 text-start transition ${on
                ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-500)]/[0.06] shadow-sm ring-1 ring-[var(--color-brand-500)]/30'
                : 'border-[var(--border-primary)] bg-[var(--bg-primary)] hover:border-[var(--color-brand-500)]/40 hover:shadow-sm'}`}>
              <div className="flex items-center justify-between">
                <s.icon size={17} className={s.tone} />
                <span className="text-xl font-bold tabular-nums text-[var(--text-primary)]">{counts[s.key] != null ? fa(counts[s.key]) : '…'}</span>
              </div>
              <div className="mt-2 text-sm font-medium text-[var(--text-primary)]">{s.label}</div>
              <div className="text-[11px] text-[var(--text-tertiary)]">{s.hint}</div>
            </button>
          );
        })}
      </div>
      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <ServerDataTable<CrmUser>
        key={refresh}
        title={`کاربران — ${active.label}`}
        columns={columns}
        fetchPage={fetchPage}
        rowKey={(u) => u.id}
        defaultSort="created_at"
        defaultDir="desc"
        extra={{ segment }}
        emptyText="کاربری با این شرایط نیست"
        toolbar={<span className="flex items-center gap-2 text-sm text-[var(--text-secondary)]"><active.icon size={15} className={active.tone} /> {active.label} — {active.hint}</span>}
      />
    </div>
  );
}
