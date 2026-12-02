'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { SupportButton } from '../support/SupportButton';
import { Trash2 } from 'lucide-react';
import { Alert, Avatar, Badge } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import type { ListParams } from '@/lib/list/params';
import { formatDate, formatRelative } from '@/lib/utils/format';
import { crmDeleteUserAction, crmSummaryAction, crmUsersAction } from './actions';
import type { CrmUser, SegmentCount } from './types';
import { SUB_LABEL } from './types';

const fa = (n: number) => n.toLocaleString('fa-IR');

const SEGMENTS: { key: string; label: string }[] = [
  { key: 'all', label: 'همه' },
  { key: 'active_7', label: 'فعال این هفته' },
  { key: 'inactive_30', label: 'بی‌ورود ۳۰ روز' },
  { key: 'never_login', label: 'هرگز وارد نشده' },
  { key: 'expiring_7', label: 'انقضا تا ۷ روز' },
  { key: 'expired', label: 'منقضی' },
  { key: 'trial', label: 'آزمایشی' },
  { key: 'never_paid', label: 'بدون پرداخت' },
  { key: 'no_company', label: 'بدون شرکت' },
];

const SUB_BADGE: Record<CrmUser['subscription_status'], 'success' | 'info' | 'danger' | 'brand' | 'default'> = {
  active: 'success', trial: 'info', expired: 'danger', none: 'default',
};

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

  // ستون‌های ضروری؛ بازه‌ی زمانی را بخش‌ها پوشش می‌دهند، پس فیلتر فقط روی نام
  const columns: ServerColumn<CrmUser>[] = [
    {
      key: 'full_name', header: 'کاربر', width: '13rem',
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={u.full_name} size={28} />
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5 truncate font-medium text-[var(--text-primary)]">
              {u.full_name}
              {!u.is_active && <Badge variant="danger" size="sm">غیرفعال</Badge>}
            </div>
            {u.email && <div className="truncate text-xs text-[var(--text-tertiary)]" dir="ltr">{u.email}</div>}
          </div>
        </div>
      ),
      value: (u) => u.full_name,
    },
    { key: 'phone', header: 'موبایل', width: '7.5rem', filterable: false, sortable: false, render: (u) => <span className="tabular-nums" dir="ltr">{u.phone}</span> },
    {
      key: 'companies', header: 'شرکت', width: '9rem', filterable: false, sortable: false,
      render: (u) => u.owned_companies
        ? <span className="text-[var(--text-secondary)]">{u.companies[0]}{u.owned_companies > 1 && <span className="text-[var(--text-tertiary)]"> +{fa(u.owned_companies - 1)}</span>}</span>
        : <span className="text-[var(--text-tertiary)]">—</span>,
      value: (u) => u.companies.join('، '),
    },
    {
      key: 'last_login_at', header: 'آخرین ورود', width: '7rem', filterable: false,
      render: (u) => u.last_login_at
        ? <span className="text-[var(--text-secondary)]" title={formatDate(u.last_login_at)}>{formatRelative(u.last_login_at)}</span>
        : <span className="text-[var(--text-tertiary)]">هرگز</span>,
      value: (u) => (u.last_login_at ? formatDate(u.last_login_at) : 'هرگز'),
    },
    {
      key: 'days_left', header: 'اشتراک', width: '8rem', filterable: false,
      render: (u) => (
        <Badge variant={SUB_BADGE[u.subscription_status]} size="sm" title={u.next_expiry_at ? `نزدیک‌ترین انقضا: ${formatDate(u.next_expiry_at)}` : undefined}>
          {SUB_LABEL[u.subscription_status]}
          {u.days_left != null && u.subscription_status !== 'expired' && ` · ${fa(u.days_left)} روز`}
        </Badge>
      ),
      value: (u) => SUB_LABEL[u.subscription_status] + (u.days_left != null ? ` (${u.days_left} روز)` : ''),
    },
    {
      key: 'created_at', header: 'ثبت‌نام', width: '6.5rem', filterable: false,
      render: (u) => <span className="tabular-nums text-[var(--text-secondary)]">{formatDate(u.created_at)}</span>, value: (u) => formatDate(u.created_at),
    },
    {
      key: 'actions', header: '', sortable: false, filterable: false, width: '10rem',
      render: (u) => (
        <div className="flex items-center gap-3"><SupportButton id={u.id} name={u.full_name} disabled={!u.is_active} /><button type="button" aria-label="حذف کاربر" title="حذف کاربر" disabled={pending} onClick={() => remove(u)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] opacity-60 transition hover:bg-[var(--danger)]/10 hover:text-[var(--danger)] hover:opacity-100">
          <Trash2 size={14} />
        </button></div>
      ),
      value: () => '',
    },
  ];

  return (
    <div className="space-y-3">
      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}
      <ServerDataTable<CrmUser>
        key={refresh}
        title={`کاربران — ${SEGMENTS.find((s) => s.key === segment)!.label}`}
        columns={columns}
        fetchPage={fetchPage}
        rowKey={(u) => u.id}
        defaultSort="created_at"
        defaultDir="desc"
        extra={{ segment }}
        emptyText="کاربری با این شرایط نیست"
        toolbar={
          <div role="tablist" aria-label="بخش‌های کاربران" className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-[var(--bg-secondary)] p-1">
            {SEGMENTS.map((s) => {
              const on = s.key === segment;
              return (
                <button key={s.key} type="button" role="tab" aria-selected={on} onClick={() => setSegment(s.key)}
                  className={`flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs transition ${on
                    ? 'bg-[var(--bg-primary)] font-medium text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
                  {s.label}
                  <span className={`tabular-nums ${on ? 'text-[var(--color-brand-600)]' : 'text-[var(--text-tertiary)]'}`}>{counts[s.key] != null ? fa(counts[s.key]) : ''}</span>
                </button>
              );
            })}
          </div>
        }
      />
    </div>
  );
}
