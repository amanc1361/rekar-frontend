'use client';

import { useState, useTransition } from 'react';
import { Filter, X, ChevronLeft, ChevronRight, History } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatIsoDateTimeJalali, toPersianDigits } from '@/lib/utils/jalali';
import {
  listActivityLogsAction,
  type ActivityLog,
  type ActivityUser,
  type ActivityListResult,
} from '@/features/activity/actions';
import { actionLabel, entityLabel, actionColor, ENTITY_LABELS, ACTION_LABELS } from '@/features/activity/helpers';

type Props = {
  tenantId: string;
  initial: ActivityListResult;
  users: ActivityUser[];
};

const PER_PAGE = 30;

export function ActivityLogClient({ tenantId, initial, users }: Props) {
  const [logs, setLogs] = useState<ActivityLog[]>(initial.data ?? []);
  const [total, setTotal] = useState(initial.total ?? 0);
  const [page, setPage] = useState(1);
  const [pending, startTransition] = useTransition();

  // فیلترها
  const [userId, setUserId] = useState('');
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  function fetchPage(nextPage: number) {
    startTransition(async () => {
      const r = await listActivityLogsAction(tenantId, {
        user_id: userId || undefined,
        entity_type: entityType || undefined,
        action: action || undefined,
        from: from || undefined,
        to: to || undefined,
        page: nextPage,
      });
      if (r.status === 'success') {
        setLogs(r.data.data ?? []);
        setTotal(r.data.total ?? 0);
        setPage(nextPage);
      }
    });
  }

  function applyFilters() {
    fetchPage(1);
  }

  function clearFilters() {
    setUserId(''); setEntityType(''); setAction(''); setFrom(''); setTo('');
    startTransition(async () => {
      const r = await listActivityLogsAction(tenantId, { page: 1 });
      if (r.status === 'success') {
        setLogs(r.data.data ?? []);
        setTotal(r.data.total ?? 0);
        setPage(1);
      }
    });
  }

  const hasFilters = userId || entityType || action || from || to;
  const selectClass = 'h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 text-sm';

  return (
    <div className="space-y-4">
      {/* فیلترها */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter size={15} className="text-[var(--text-tertiary)]" />
            <span className="text-sm font-medium">فیلترها</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <select value={userId} onChange={(e) => setUserId(e.target.value)} className={selectClass}>
              <option value="">همه کاربران</option>
              {users.map((u) => (
                <option key={u.user_id} value={u.user_id}>{u.user_name}</option>
              ))}
            </select>

            <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className={selectClass}>
              <option value="">همه بخش‌ها</option>
              {Object.entries(ENTITY_LABELS).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>

            <select value={action} onChange={(e) => setAction(e.target.value)} className={selectClass}>
              <option value="">همه عملیات</option>
              {Object.entries(ACTION_LABELS).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>

            <input
              type="date" value={from} onChange={(e) => setFrom(e.target.value)}
              className={selectClass} aria-label="از تاریخ"
            />
            <input
              type="date" value={to} onChange={(e) => setTo(e.target.value)}
              className={selectClass} aria-label="تا تاریخ"
            />
          </div>
          <div className="flex gap-2 mt-3">
            <Button size="sm" onClick={applyFilters} disabled={pending}>اعمال فیلتر</Button>
            {hasFilters && (
              <Button size="sm" variant="ghost" iconStart={<X size={14} />} onClick={clearFilters} disabled={pending}>
                پاک‌کردن
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* نتایج */}
      <div className="text-xs text-[var(--text-tertiary)]">
        {toPersianDigits(total)} رویداد ثبت شده
      </div>

      {logs.length === 0 ? (
        <Card>
          <CardContent className="py-12 flex flex-col items-center gap-2 text-[var(--text-tertiary)]">
            <History size={32} />
            <span className="text-sm">رویدادی برای نمایش وجود ندارد</span>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-[var(--border-primary)]">
              {logs.map((log) => (
                <li key={log.id} className="flex items-start gap-3 p-4">
                  <span
                    className="mt-1 flex-shrink-0 w-2 h-2 rounded-full"
                    style={{ backgroundColor: actionColor(log.action) }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-[var(--text-primary)]">{log.user_name || 'سیستم'}</span>
                      <span className="text-sm text-[var(--text-secondary)]">{actionLabel(log.action)}</span>
                      <span
                        className="text-xs rounded px-1.5 py-0.5"
                        style={{
                          backgroundColor: `color-mix(in oklch, ${actionColor(log.action)} 12%, transparent)`,
                          color: actionColor(log.action),
                        }}
                      >
                        {entityLabel(log.entity_type)}
                      </span>
                    </div>
                    {log.entity_label && log.entity_label !== entityLabel(log.entity_type) && (
                      <div className="text-sm text-[var(--text-secondary)] mt-0.5 truncate">{log.entity_label}</div>
                    )}
                  </div>
                  <span className="flex-shrink-0 text-xs text-[var(--text-tertiary)] tabular-nums">
                    {formatIsoDateTimeJalali(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* صفحه‌بندی */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            size="sm" variant="ghost"
            iconStart={<ChevronRight size={16} />}
            onClick={() => fetchPage(page - 1)}
            disabled={page <= 1 || pending}
          >
            قبلی
          </Button>
          <span className="text-sm text-[var(--text-secondary)] tabular-nums">
            {toPersianDigits(page)} از {toPersianDigits(totalPages)}
          </span>
          <Button
            size="sm" variant="ghost"
            iconStart={<ChevronLeft size={16} />}
            onClick={() => fetchPage(page + 1)}
            disabled={page >= totalPages || pending}
          >
            بعدی
          </Button>
        </div>
      )}
    </div>
  );
}
