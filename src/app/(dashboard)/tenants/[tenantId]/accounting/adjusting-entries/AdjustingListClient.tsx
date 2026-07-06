'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CalendarClock, Plus, Play, RotateCcw, Trash2, Ban, Eye, CheckCircle2, ChevronDown, Clock, Repeat as RepeatIcon, XCircle } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  executeAdjustingAction, reverseAdjustingAction,
  cancelAdjustingAction, deleteAdjustingAction,
} from '@/features/accounting/actions';
import type {
  AdjustingEntry, AdjustmentStatus,
} from '@/features/accounting/api';
import type { FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  selectedFyId: string;
  statusFilter?: AdjustmentStatus;
  entries: AdjustingEntry[];
};

const STATUS_META: Record<AdjustmentStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger'; icon: typeof Clock }> = {
  pending:   { label: 'در انتظار',   variant: 'warning', icon: Clock },
  executed:  { label: 'اجرا شده',    variant: 'success', icon: CheckCircle2 },
  reversed:  { label: 'معکوس شده',   variant: 'default', icon: RepeatIcon },
  cancelled: { label: 'لغو شده',     variant: 'danger',  icon: XCircle },
};

const TYPE_LABELS: Record<string, string> = {
  prepaid_expense: 'پیش‌پرداخت',
  unearned_revenue: 'پیش‌دریافت',
  accrued_expense: 'هزینه معوق',
  accrued_revenue: 'درآمد معوق',
  depreciation: 'استهلاک',
  bad_debt_provision: 'ذخیره مطالبات',
  inventory_adjustment: 'تعدیل موجودی',
  custom: 'سفارشی',
};

export function AdjustingListClient({
  tenantId, fiscalYears, selectedFyId, statusFilter, entries: initial,
}: Props) {
  const router = useRouter();
  const [entries, setEntries] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleFyChange = (fyId: string) => {
    const q = new URLSearchParams();
    q.set('fy', fyId);
    if (statusFilter) q.set('status', statusFilter);
    router.push(`/tenants/${tenantId}/accounting/adjusting-entries?${q.toString()}`);
  };

  const handleStatusFilter = (status: AdjustmentStatus | null) => {
    const q = new URLSearchParams();
    q.set('fy', selectedFyId);
    if (status) q.set('status', status);
    router.push(`/tenants/${tenantId}/accounting/adjusting-entries?${q.toString()}`);
  };

  const handleAction = async (
    action: 'execute' | 'reverse' | 'cancel' | 'delete',
    id: string, title: string,
  ) => {
    const confirms: Record<string, string> = {
      execute: `سند تعدیل برای "${title}" صادر شود؟\n\nاین کار یک سند دائم ایجاد می‌کند.`,
      reverse: `سند معکوس برای "${title}" صادر شود؟`,
      cancel:  `تعدیل "${title}" لغو شود؟`,
      delete:  `تعدیل "${title}" حذف شود؟`,
    };
    if (!await confirmAction(confirms[action])) return;

    setError(null);
    setSuccess(null);
    setBusyId(id);
    startTransition(async () => {
      let r;
      if (action === 'execute') r = await executeAdjustingAction(tenantId, id);
      else if (action === 'reverse') r = await reverseAdjustingAction(tenantId, id);
      else if (action === 'cancel') r = await cancelAdjustingAction(tenantId, id);
      else r = await deleteAdjustingAction(tenantId, id);

      setBusyId(null);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      if (action === 'execute' && 'journal_entry_id' in (r.data as any)) {
        const d: any = r.data;
        setSuccess(`سند تعدیل با شماره ${toFa(d.document_number)} صادر شد`);
        setEntries((cur) => cur.map((e) =>
          e.id === id ? { ...e, status: 'executed' as AdjustmentStatus, adjustment_entry_id: d.journal_entry_id } : e
        ));
      } else if (action === 'reverse' && 'journal_entry_id' in (r.data as any)) {
        const d: any = r.data;
        setSuccess(`سند معکوس با شماره ${toFa(d.document_number)} صادر شد`);
        setEntries((cur) => cur.map((e) =>
          e.id === id ? { ...e, status: 'reversed' as AdjustmentStatus, reversal_entry_id: d.journal_entry_id } : e
        ));
      } else if (action === 'cancel') {
        setEntries((cur) => cur.map((e) =>
          e.id === id ? { ...e, status: 'cancelled' as AdjustmentStatus } : e
        ));
      } else {
        setEntries((cur) => cur.filter((e) => e.id !== id));
      }
      router.refresh();
    });
  };

  // شمارش وضعیت‌ها
  const counts = {
    all: entries.length,
    pending: entries.filter((e) => e.status === 'pending').length,
    executed: entries.filter((e) => e.status === 'executed').length,
    reversed: entries.filter((e) => e.status === 'reversed').length,
    cancelled: entries.filter((e) => e.status === 'cancelled').length,
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تعدیلات پایان دوره
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            پیش‌پرداخت، پیش‌دریافت، معوقات و ذخایر — صدور خودکار سند تعدیل و سند معکوس
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/adjusting-entries/new?fy=${selectedFyId}`}>
          <Button variant="primary" iconStart={<Plus size={14} />}>
            تعدیل جدید
          </Button>
        </Link>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            {success}
          </div>
        </Alert>
      )}

      {/* فیلتر دوره مالی */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">دوره مالی</label>
              <div className="relative">
                <select
                  value={selectedFyId}
                  onChange={(e) => handleFyChange(e.target.value)}
                  disabled={pending}
                  className="w-full h-9 px-3 pr-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm appearance-none"
                >
                  {fiscalYears.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.name}{y.status === 'closed' ? ' — بسته' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              <FilterChip
                active={!statusFilter}
                onClick={() => handleStatusFilter(null)}
                label={`همه (${toFa(counts.all)})`}
              />
              {Object.entries(STATUS_META).map(([k, v]) => (
                <FilterChip
                  key={k}
                  active={statusFilter === k}
                  onClick={() => handleStatusFilter(k as AdjustmentStatus)}
                  label={`${v.label} (${toFa(counts[k as keyof typeof counts])})`}
                  variant={v.variant}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <CalendarClock size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">تعدیلی ثبت نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              برای شروع، اولین تعدیل پایان دوره را ثبت کنید
            </p>
            <Link href={`/tenants/${tenantId}/accounting/adjusting-entries/new?fy=${selectedFyId}`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>
                ثبت تعدیل
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2 text-start">عنوان</th>
                  <th className="px-4 py-2 text-start w-32">نوع</th>
                  <th className="px-4 py-2 text-start w-28">تاریخ</th>
                  <th className="px-4 py-2 text-end w-36">مبلغ</th>
                  <th className="px-4 py-2 text-start w-28">وضعیت</th>
                  <th className="px-4 py-2 text-end w-44"></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const meta = STATUS_META[e.status];
                  return (
                    <tr key={e.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{e.title}</div>
                        {e.description && (
                          <div className="text-xs text-[var(--text-tertiary)] mt-0.5 line-clamp-1">
                            {e.description}
                          </div>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          {e.is_recurring && (
                            <Badge variant="default">
                              <RepeatIcon size={10} className="ml-1" />
                              تکرارشونده
                            </Badge>
                          )}
                          {e.auto_reverse && (
                            <Badge variant="default">معکوس خودکار</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs">{TYPE_LABELS[e.adjustment_type] || e.adjustment_type}</td>
                      <td className="px-4 py-2.5 text-xs tabular-nums" dir="ltr">
                        {formatIsoJalali(e.adjustment_date)}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                        {formatNumber(e.total_amount)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          {e.status === 'pending' && (
                            <>
                              <Button
                                variant="primary" size="sm"
                                iconStart={<Play size={11} />}
                                onClick={() => handleAction('execute', e.id, e.title)}
                                disabled={busyId === e.id || pending}
                                loading={busyId === e.id}
                              >
                                اجرا
                              </Button>
                              <button
                                type="button" title="لغو"
                                onClick={() => handleAction('cancel', e.id, e.title)}
                                disabled={pending}
                                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--warning)] hover:bg-[var(--interactive-hover)]"
                              >
                                <Ban size={12} />
                              </button>
                              <button
                                type="button" title="حذف"
                                onClick={() => handleAction('delete', e.id, e.title)}
                                disabled={pending}
                                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                              >
                                <Trash2 size={12} />
                              </button>
                            </>
                          )}
                          {e.status === 'executed' && (
                            <>
                              {e.adjustment_entry_id && (
                                <Link href={`/tenants/${tenantId}/accounting/journal/${e.adjustment_entry_id}`}>
                                  <button
                                    type="button" title="مشاهده سند"
                                    className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
                                  >
                                    <Eye size={12} />
                                  </button>
                                </Link>
                              )}
                              {e.auto_reverse && e.reverse_date && (
                                <Button
                                  variant="outline" size="sm"
                                  iconStart={<RotateCcw size={11} />}
                                  onClick={() => handleAction('reverse', e.id, e.title)}
                                  disabled={busyId === e.id || pending}
                                  loading={busyId === e.id}
                                >
                                  معکوس
                                </Button>
                              )}
                            </>
                          )}
                          {e.status === 'reversed' && e.reversal_entry_id && (
                            <Link href={`/tenants/${tenantId}/accounting/journal/${e.reversal_entry_id}`}>
                              <Button variant="ghost" size="sm" iconStart={<Eye size={11} />}>
                                سند معکوس
                              </Button>
                            </Link>
                          )}
                          {e.status === 'cancelled' && (
                            <button
                              type="button" title="حذف"
                              onClick={() => handleAction('delete', e.id, e.title)}
                              disabled={pending}
                              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function FilterChip({
  active, onClick, label, variant = 'default',
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}) {
  void variant;
  const cls = active
    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
    : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-[var(--color-brand-300)]';
  return (
    <button
      type="button" onClick={onClick}
      className={`h-8 rounded-md border-2 px-3 text-xs font-medium transition-all ${cls}`}
    >
      {label}
    </button>
  );
}
