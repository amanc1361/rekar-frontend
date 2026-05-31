'use client';

import { useState, useTransition, useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus, Calendar, Edit, Trash2, Lock, Unlock, Save, X, Sparkles, FileText,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  createFiscalYearAction, updateFiscalYearAction, deleteFiscalYearAction,
  closeFiscalYearAction, reopenFiscalYearAction, initialFormState,
} from '@/features/accounting/actions';
import { useActiveFiscalYear } from '@/features/accounting/hooks/active_fiscal_year';
import type { FiscalYearAccounting } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatJalali, isoToJalali } from '@/lib/utils/jalali';

type Props = {
  tenantId: string;
  initialList: FiscalYearAccounting[];
};

const statusLabels: Record<string, { label: string; variant: 'success' | 'warning' | 'default' }> = {
  open: { label: 'باز', variant: 'success' },
  closing: { label: 'در حال بستن', variant: 'warning' },
  closed: { label: 'بسته', variant: 'default' },
  archived: { label: 'بایگانی', variant: 'default' },
};

function formatJalaliDate(isoDate: string): string {
  const jalaliDate = isoToJalali(isoDate);
  return jalaliDate ? formatJalali(jalaliDate) : isoDate;
}

export function FiscalYearsClient({ tenantId, initialList }: Props) {
  const router = useRouter();
  const { refresh: refreshActiveFY } = useActiveFiscalYear();
  const [showForm, setShowForm] = useState(initialList.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const action = createFiscalYearAction.bind(null, tenantId);
  const [state, formAction, pending] = useActionState(action, initialFormState);

  // Track which state we've already reacted to, to avoid infinite refresh loop
  const lastHandledRef = useRef<typeof state | null>(null);

  useEffect(() => {
    if (!state.ok) return;
    if (lastHandledRef.current === state) return;
    lastHandledRef.current = state;

    setShowForm(false);
    setStartDate('');
    setEndDate('');
    router.refresh();
    void refreshActiveFY();
  }, [state, router, refreshActiveFY]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault();
        setShowForm(true);
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  return (
    <div className="space-y-4">
      {!showForm && (
        <div className="flex justify-end">
          <div className="group relative inline-flex">
            <Button
              variant="primary"
              size="sm"
              iconStart={<Plus size={14} />}
              onClick={() => setShowForm(true)}
              aria-keyshortcuts="F2"
            >
              سال مالی جدید
            </Button>
            <span className="pointer-events-none absolute end-0 top-full z-10 mt-1.5 whitespace-nowrap rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              میانبر: <kbd className="font-mono text-[10px]">F2</kbd>
            </span>
          </div>
        </div>
      )}

      {showForm && (
        <Card>
          <CardContent className="p-5">
            <form action={formAction} className="space-y-4">
              {state.message && !state.ok && (
                <Alert variant="danger">{state.message}</Alert>
              )}

              <FormField label="نام" required htmlFor="fy_name" error={state.fieldErrors?.name}>
                <Input id="fy_name" name="name" placeholder="۱۴۰۳" required />
              </FormField>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField
                  label="تاریخ شروع"
                  required
                  htmlFor="start_date"
                  error={state.fieldErrors?.start_date}
                >
                  <JalaliDateInput
                    id="start_date"
                    name="start_date"
                    value={startDate}
                    onChange={setStartDate}
                    required
                    error={!!state.fieldErrors?.start_date}
                  />
                </FormField>
                <FormField
                  label="تاریخ پایان"
                  required
                  htmlFor="end_date"
                  error={state.fieldErrors?.end_date}
                >
                  <JalaliDateInput
                    id="end_date"
                    name="end_date"
                    value={endDate}
                    onChange={setEndDate}
                    min={startDate || undefined}
                    required
                    error={!!state.fieldErrors?.end_date}
                  />
                </FormField>
              </div>

              <div className="flex justify-end gap-2">
                {initialList.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowForm(false)}
                    disabled={pending}
                  >
                    انصراف
                  </Button>
                )}
                <Button type="submit" variant="primary" loading={pending}>
                  ساخت سال مالی
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {initialList.length === 0 && !showForm ? (
        <div className="text-center py-12 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <Calendar size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            هنوز سال مالی تعریف نشده است
          </p>
        </div>
      ) : initialList.length > 0 && (
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start">نام</th>
                <th className="px-3 py-2 text-start">دوره</th>
                <th className="px-3 py-2 text-start w-24">وضعیت</th>
                <th className="px-3 py-2 w-44"></th>
              </tr>
            </thead>
            <tbody>
              {initialList.map((fy) =>
                editingId === fy.id ? (
                  <EditRow
                    key={fy.id}
                    fy={fy}
                    tenantId={tenantId}
                    onCancel={() => setEditingId(null)}
                    onSaved={() => { setEditingId(null); router.refresh(); }}
                  />
                ) : (
                  <ReadRow
                    key={fy.id}
                    fy={fy}
                    tenantId={tenantId}
                    onEdit={() => { setEditingId(fy.id); setActionError(null); }}
                    onActionError={setActionError}
                  />
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── ReadRow ────────────────────────────────────────────────────

function ReadRow({
  fy, tenantId, onEdit, onActionError,
}: {
  fy: FiscalYearAccounting;
  tenantId: string;
  onEdit: () => void;
  onActionError: (msg: string | null) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const s = statusLabels[fy.status] ?? statusLabels.open;

  const handleDelete = () => {
    if (!confirm(`سال مالی "${fy.name}" حذف خواهد شد. این عمل غیرقابل بازگشت است.`)) return;
    onActionError(null);
    startTransition(async () => {
      const result = await deleteFiscalYearAction(tenantId, fy.id);
      if (result.status === 'success') router.refresh();
      else onActionError(result.message ?? 'خطا در حذف');
    });
  };

  const handleClose = () => {
    if (!confirm(`سال مالی "${fy.name}" بسته شود؟ پس از بستن، نمی‌توان سند جدید ثبت کرد.`)) return;
    onActionError(null);
    startTransition(async () => {
      const result = await closeFiscalYearAction(tenantId, fy.id);
      if (result.status === 'success') router.refresh();
      else onActionError(result.message ?? 'خطا');
    });
  };

  const handleReopen = () => {
    if (!confirm(`سال مالی "${fy.name}" دوباره باز شود؟`)) return;
    onActionError(null);
    startTransition(async () => {
      const result = await reopenFiscalYearAction(tenantId, fy.id);
      if (result.status === 'success') router.refresh();
      else onActionError(result.message ?? 'خطا');
    });
  };

  // وضعیت پیشرفت بستن — برای نمایش progress در ردیف
  const reDone = !!fy.revenue_expense_closed_at;
  const plDone = !!fy.profit_loss_transferred_at;
  const bsDone = !!fy.balance_sheet_closed_at;
  const closeProgress = [reDone, plDone, bsDone].filter(Boolean).length;
  const isInProgress = fy.status === 'open' && closeProgress > 0;
  const isClosingOrInProgress = fy.status === 'closing' || isInProgress;

  return (
    <tr className="border-b border-[var(--border-primary)] last:border-0">
      <td className="px-3 py-2 font-medium text-[var(--text-primary)]">{fy.name}</td>
      <td className="px-3 py-2 text-[var(--text-secondary)]" dir="ltr">
        {formatJalaliDate(fy.start_date)} → {formatJalaliDate(fy.end_date)}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={s.variant}>{s.label}</Badge>
          {isInProgress && (
            <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
              ({closeProgress}/۳ مرحله بستن)
            </span>
          )}
        </div>
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-1">
          {fy.status === 'open' && !isInProgress && (
            <>
              <button
                type="button"
                onClick={onEdit}
                disabled={pending}
                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
                aria-label="ویرایش"
                title="ویرایش"
              >
                <Edit size={13} />
              </button>
              <Link
                href={`/tenants/${tenantId}/accounting/fiscal-years/${fy.id}/close`}
                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--warning)] hover:bg-[var(--interactive-hover)]"
                aria-label="بستن سال مالی"
                title="شروع فرایند بستن سال مالی"
              >
                <Lock size={13} />
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                aria-label="حذف"
                title="حذف"
              >
                <Trash2 size={13} />
              </button>
            </>
          )}
          {isClosingOrInProgress && (
            <Link href={`/tenants/${tenantId}/accounting/fiscal-years/${fy.id}/close`}>
              <Button variant="outline" size="sm" iconStart={<Sparkles size={13} />}>
                ادامه بستن
              </Button>
            </Link>
          )}
          {fy.status === 'closed' && (
            <Link
              href={`/tenants/${tenantId}/accounting/fiscal-years/${fy.id}/close`}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--success)] hover:bg-[var(--interactive-hover)]"
              aria-label="بازکردن"
              title="مدیریت بستن / بازکردن سال مالی"
            >
              <Unlock size={13} />
            </Link>
          )}
        </div>
      </td>
    </tr>
  );
}

// ── EditRow ────────────────────────────────────────────────────

function EditRow({
  fy, tenantId, onCancel, onSaved,
}: {
  fy: FiscalYearAccounting;
  tenantId: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(fy.name);
  const [startDate, setStartDate] = useState(fy.start_date);
  const [endDate, setEndDate] = useState(fy.end_date);

  const handleSave = () => {
    setError(null);
    if (!name.trim()) {
      setError('نام الزامی است');
      return;
    }
    startTransition(async () => {
      const result = await updateFiscalYearAction(tenantId, fy.id, {
        name: name.trim(),
        start_date: startDate,
        end_date: endDate,
      });
      if (result.status === 'success') onSaved();
      else setError(result.message ?? 'خطا');
    });
  };

  return (
    <tr className="border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
      <td className="px-3 py-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} className="h-9" />
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-1" dir="ltr">
          <JalaliDateInput
            value={startDate}
            onChange={setStartDate}
            className="min-w-36"
            required
          />
          <span className="text-[var(--text-tertiary)]">→</span>
          <JalaliDateInput
            value={endDate}
            onChange={setEndDate}
            min={startDate || undefined}
            className="min-w-36"
            required
          />
        </div>
        {error && <p className="mt-1 text-xs text-[var(--danger)]">{error}</p>}
      </td>
      <td className="px-3 py-2">
        <Badge variant="success">باز</Badge>
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={handleSave}
            disabled={pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--success)] hover:bg-[var(--interactive-hover)]"
            aria-label="ذخیره"
          >
            <Save size={13} />
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
            aria-label="انصراف"
          >
            <X size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
