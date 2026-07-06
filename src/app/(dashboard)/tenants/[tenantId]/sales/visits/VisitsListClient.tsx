'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useMemo, useTransition } from 'react';
import Link from 'next/link';
import { Plus, Trash2, ExternalLink, Clock, CheckCircle2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { listVisitsAction, deleteVisitAction } from '@/features/agents/actions';
import { VISIT_OUTCOME_LABELS, VISIT_OUTCOME_BADGES } from '@/features/agents/helpers';
import { toFa, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { VisitLog, VisitOutcome } from '@/types/api';

type Props = {
  tenantId: string;
  initialList: VisitLog[];
};

export function VisitsListClient({ tenantId, initialList }: Props) {
  const [list, setList] = useState(initialList);
  const [outcomeFilter, setOutcomeFilter] = useState<VisitOutcome | 'all'>('all');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    if (outcomeFilter === 'all') return list;
    return list.filter((v) => v.outcome === outcomeFilter);
  }, [list, outcomeFilter]);

  const counts = useMemo(() => {
    const c: Record<VisitOutcome, number> = {
      order_placed: 0, no_order: 0, not_present: 0, rescheduled: 0, cancelled: 0,
    };
    for (const v of list) c[v.outcome]++;
    return c;
  }, [list]);

  const conversionRate = useMemo(() => {
    if (list.length === 0) return 0;
    return Math.round((counts.order_placed / list.length) * 100);
  }, [list, counts]);

  const handleDelete = async (v: VisitLog) => {
    if (!await confirmAction(`ویزیت "${v.customer_name}" در تاریخ ${formatIsoJalali(v.visit_date)} حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteVisitAction(tenantId, v.id);
      if (r.status === 'success') {
        setList((cur) => cur.filter((x) => x.id !== v.id));
      } else { setError(r.message); }
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold">
            گزارش ویزیت
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-0.5">
            {toFa(list.length)} ویزیت ثبت‌شده — نرخ تبدیل به سفارش: <strong>{toFa(conversionRate)}%</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/sales/visits/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>
              ثبت ویزیت جدید
            </Button>
          </Link>
        </div>
      </div>

      {/* Outcome chips */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
        <button
          onClick={() => setOutcomeFilter('all')}
          className={cn(
            'relative p-2.5 pe-8 rounded-md border-2 text-xs text-start transition-all',
            outcomeFilter === 'all'
              ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
              : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
          )}
        >
          {outcomeFilter === 'all' && <CheckCircle2 size={15} className="absolute end-2 top-2 text-[var(--color-brand-500)]" aria-hidden="true" />}
          <div>همه</div>
          <div className="text-base font-bold tabular-nums mt-0.5">{toFa(list.length)}</div>
        </button>
        {(Object.keys(counts) as VisitOutcome[]).map((o) => (
          <button
            key={o}
            onClick={() => setOutcomeFilter(outcomeFilter === o ? 'all' : o)}
            className={cn(
              'relative p-2.5 pe-8 rounded-md border-2 text-xs text-start transition-all',
              outcomeFilter === o
                ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
            )}
          >
            {outcomeFilter === o && <CheckCircle2 size={15} className="absolute end-2 top-2 text-[var(--color-brand-500)]" aria-hidden="true" />}
            <div className="truncate">{VISIT_OUTCOME_LABELS[o]}</div>
            <div className="text-base font-bold tabular-nums mt-0.5">{toFa(counts[o])}</div>
          </button>
        ))}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
              {list.length === 0
                ? 'هنوز هیچ ویزیتی ثبت نشده است.'
                : 'با این فیلتر، ویزیتی یافت نشد.'}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="p-3 text-start">ویزیتور</th>
                  <th className="p-3 text-start">مشتری</th>
                  <th className="p-3 text-start">تاریخ / زمان</th>
                  <th className="p-3 text-start">مدت</th>
                  <th className="p-3 text-start">نتیجه</th>
                  <th className="p-3 text-start">سند مرتبط</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                    <td className="p-3 font-medium text-sm">{v.agent_name}</td>
                    <td className="p-3 text-sm">{v.customer_name}</td>
                    <td className="p-3 text-xs">
                      <div>{formatIsoJalali(v.visit_date)}</div>
                      {v.visit_time && (
                        <div className="text-[var(--text-tertiary)] tabular-nums" dir="ltr">{v.visit_time}</div>
                      )}
                    </td>
                    <td className="p-3 text-xs tabular-nums">
                      {v.duration_minutes ? (
                        <span className="flex items-center gap-1">
                          <Clock size={10} />
                          {toFa(v.duration_minutes)} دقیقه
                        </span>
                      ) : <span className="text-[var(--text-tertiary)]">—</span>}
                    </td>
                    <td className="p-3">
                      <Badge variant={VISIT_OUTCOME_BADGES[v.outcome]} size="sm">
                        {VISIT_OUTCOME_LABELS[v.outcome]}
                      </Badge>
                    </td>
                    <td className="p-3 text-xs">
                      {v.related_sales_doc_id ? (
                        <Link
                          href={`/tenants/${tenantId}/sales/documents/${v.related_sales_doc_id}`}
                          className="text-[var(--primary)] hover:underline flex items-center gap-1"
                        >
                          مشاهده
                          <ExternalLink size={10} />
                        </Link>
                      ) : <span className="text-[var(--text-tertiary)]">—</span>}
                    </td>
                    <td className="p-3 text-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        iconStart={<Trash2 size={11} />}
                        onClick={() => handleDelete(v)}
                        disabled={pending}
                      >
                        حذف
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
