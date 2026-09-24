'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Inbox, Search } from 'lucide-react';
import { DataTable, EmptyState, Input, Pagination, Select, type DataTableColumn } from '@/components/ui';
import { cn, formatRelative, toFa } from '@/lib/utils';
import { TICKET_PRIORITY_LABELS, TICKET_SCOPE_SHORT, TICKET_TYPE_LABELS } from '../helpers';
import type { PaginationMeta, Ticket, TicketCategory, TicketDepartment } from '../types';
import { PrivateBadge, TicketPriorityBadge, TicketSLABadge, TicketStatusBadge } from './TicketBadges';

type Props = {
  tickets: Ticket[];
  meta: PaginationMeta;
  /** مسیر پایه‌ی جزئیات؛ شناسه‌ی تیکت به آن اضافه می‌شود.
   *  (رشته و نه تابع، چون از کامپوننت سرور پاس داده می‌شود) */
  detailBase: string;
  categories?: TicketCategory[];
  departments?: TicketDepartment[];
  /** نمایش ستون شرکت (برای صف پشتیبانی سامانه) */
  showTenant?: boolean;
};

/** تب‌های سریع — همان چیزی که کارشناس بیشتر از همه لازم دارد */
const VIEWS = [
  { key: 'open', label: 'باز' },
  { key: 'mine', label: 'ارجاع‌شده به من' },
  { key: 'unassigned', label: 'بدون کارشناس' },
  { key: 'overdue', label: 'نقض SLA' },
  { key: 'closed', label: 'بسته‌شده' },
  { key: 'all', label: 'همه' },
] as const;

/**
 * فهرست تیکت‌ها. فیلترها در URL نگه داشته می‌شوند تا لینک قابل اشتراک
 * باشد و دکمه‌ی بازگشت مرورگر همان فیلتر را برگرداند.
 */
export function TicketsListClient({ tickets, meta, detailBase, categories = [], departments = [], showTenant }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const view = sp.get('view') ?? 'open';
  const [search, setSearch] = useState(sp.get('search') ?? '');

  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    router.push(`${pathname}?${next.toString()}`);
  };

  const columns: DataTableColumn<Ticket>[] = [
    {
      key: 'num', header: '#', width: 'w-16', numeric: true,
      render: (t) => <span className="font-mono text-xs text-[var(--text-tertiary)]">{toFa(t.ticket_number)}</span>,
    },
    {
      key: 'subject', header: 'موضوع',
      render: (t) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-medium text-[var(--text-primary)]">{t.subject}</span>
            {t.is_private && <PrivateBadge />}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--text-tertiary)]">
            <span className={cn(t.scope === 'platform' && 'text-[var(--info)]')}>
              {t.scope === 'platform' ? TICKET_SCOPE_SHORT.platform : TICKET_TYPE_LABELS[t.ticket_type]?.label}
            </span>
            {t.category_name && <span>· {t.category_name}</span>}
            {t.related_label && <span>· {t.related_label}</span>}
            <span>· {toFa(t.message_count)} پیام</span>
          </div>
        </div>
      ),
    },
    ...(showTenant
      ? [{ key: 'tenant', header: 'شرکت', render: (t: Ticket) => <span className="text-sm">{t.tenant_name || '—'}</span> }]
      : []),
    { key: 'requester', header: 'ثبت‌کننده', render: (t) => <span className="text-sm">{t.requester_name}</span> },
    {
      key: 'assignee', header: 'کارشناس',
      render: (t) => (
        <span className={cn('text-sm', !t.assignee_name && 'text-[var(--text-tertiary)]')}>
          {t.assignee_name || '—'}
        </span>
      ),
    },
    { key: 'priority', header: 'اولویت', render: (t) => <TicketPriorityBadge priority={t.priority} /> },
    {
      key: 'status', header: 'وضعیت',
      render: (t) => (
        <div className="flex flex-col items-start gap-0.5">
          <TicketStatusBadge status={t.status} />
          <TicketSLABadge ticket={t} />
        </div>
      ),
    },
    {
      key: 'activity', header: 'آخرین فعالیت',
      render: (t) => <span className="text-xs text-[var(--text-tertiary)]">{formatRelative(t.last_activity_at)}</span>,
    },
  ];

  return (
    <div className="space-y-3">
      {/* تب‌ها */}
      <div className="flex flex-wrap gap-1 border-b border-[var(--border-primary)]" role="tablist">
        {VIEWS.filter((v) => !(showTenant && (v.key === 'mine' || v.key === 'unassigned'))).map((v) => (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={view === v.key}
            onClick={() => setParam({ view: v.key })}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm transition-colors',
              view === v.key
                ? 'border-[var(--color-brand-600)] font-medium text-[var(--color-brand-600)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* فیلترها */}
      <div className="flex flex-wrap items-center gap-2">
        <form
          className="min-w-[220px] flex-1"
          onSubmit={(e) => { e.preventDefault(); setParam({ search: search.trim() }); }}
        >
          <Input
            iconStart={<Search size={15} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در موضوع یا شماره‌ی تیکت… (Enter)"
          />
        </form>
        <Select
          value={sp.get('priority') ?? ''}
          onChange={(e) => setParam({ priority: e.target.value })}
          aria-label="اولویت"
          wrapperClassName="w-36"
        >
          <option value="">همه‌ی اولویت‌ها</option>
          {Object.entries(TICKET_PRIORITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        {categories.length > 0 && (
          <Select
            value={sp.get('category_id') ?? ''}
            onChange={(e) => setParam({ category_id: e.target.value })}
            aria-label="دسته"
            wrapperClassName="w-40"
          >
            <option value="">همه‌ی دسته‌ها</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        )}
        {departments.length > 0 && (
          <Select
            value={sp.get('department_id') ?? ''}
            onChange={(e) => setParam({ department_id: e.target.value })}
            aria-label="واحد"
            wrapperClassName="w-40"
          >
            <option value="">همه‌ی واحدها</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={tickets}
        rowKey={(t) => t.id}
        onRowClick={(t) => router.push(`${detailBase}/${t.id}`)}
        density="compact"
        minWidth={820}
        rowClassName={(t) => (t.is_response_overdue || t.is_resolution_overdue ? 'bg-[var(--danger)]/5' : undefined)}
        empty={
          <EmptyState
            icon={Inbox}
            title="تیکتی پیدا نشد"
            description={view === 'open' ? 'همه‌ی تیکت‌ها پاسخ گرفته‌اند.' : 'فیلترها را تغییر دهید.'}
          />
        }
      />

      <Pagination page={meta.page} perPage={meta.per_page} total={meta.total} />
    </div>
  );
}
