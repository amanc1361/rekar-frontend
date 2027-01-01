'use client';

import { TypeToConfirmDialog } from '@/components/ui/TypeToConfirmDialog';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { useClaimLocalShortcuts } from '@/components/keyboard/localShortcuts';


import { useState, useTransition, useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus, Calendar, Edit, Trash2, Lock, Unlock, Save, X, Sparkles, FileText, CheckCircle2,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  createFiscalYearAction, updateFiscalYearAction, deleteFiscalYearAction,
  closeFiscalYearAction, reopenFiscalYearAction, initialFormState,
} from '@/features/accounting/actions';
import { selectFiscalYearAction } from '@/features/accounting/context/actions';
import { useActiveFiscalYear } from '@/features/accounting/hooks/active_fiscal_year';
import type { FiscalYearAccounting } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { cn } from '@/lib/utils';
import { formatJalali, isoToJalali, jalaliToIso, todayIsoDate, getJalaliMonthLength } from '@/lib/utils/jalali';

type Props = {
  tenantId: string;
  initialList: FiscalYearAccounting[];
  selectedFiscalYearId?: string | null;
};

// پیش‌فرض منطقی برای دوره مالی: ابتدای فروردین تا پایان اسفند سال جاری شمسی
function defaultFiscalYearRange(): { start: string; end: string; name: string } {
  const today = isoToJalali(todayIsoDate());
  const year = today?.year ?? 1404;
  const start = jalaliToIso({ year, month: 1, day: 1 });
  const end = jalaliToIso({ year, month: 12, day: getJalaliMonthLength(year, 12) });
  return { start, end, name: String(year) };
}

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

export function FiscalYearsClient({ tenantId, initialList, selectedFiscalYearId = null }: Props) {
  const router = useRouter();
  const { refresh: refreshActiveFY } = useActiveFiscalYear();
  const [showForm, setShowForm] = useState(initialList.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const fyDefaults = defaultFiscalYearRange();
  const [startDate, setStartDate] = useState(fyDefaults.start);
  const [endDate, setEndDate] = useState(fyDefaults.end);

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

  useClaimLocalShortcuts(['F2']);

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
              دوره مالی جدید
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
                <Input id="fy_name" name="name" placeholder="۱۴۰۳" defaultValue={fyDefaults.name} required />
              </FormField>

              <FormField label="شرح" htmlFor="fy_description" error={state.fieldErrors?.description}>
                <textarea
                  id="fy_description"
                  name="description"
                  rows={2}
                  placeholder="توضیح اختیاری برای این دوره مالی"
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[var(--text-primary)] resize-none"
                />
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
                  ساخت دوره مالی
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
            هنوز دوره مالی تعریف نشده است
          </p>
        </div>
      ) : initialList.length > 0 && (
        <div className="rounded-lg border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-4 py-3 text-start font-medium">نام</th>
                <th className="px-4 py-3 text-start font-medium">شرح</th>
                <th className="px-4 py-3 text-start font-medium">دوره</th>
                <th className="px-4 py-3 text-start font-medium w-28">وضعیت</th>
                <th className="px-4 py-3 text-end font-medium">عملیات</th>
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
                    isActive={fy.id === selectedFiscalYearId}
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
  fy, tenantId, isActive, onEdit, onActionError,
}: {
  fy: FiscalYearAccounting;
  tenantId: string;
  isActive: boolean;
  onEdit: () => void;
  onActionError: (msg: string | null) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const s = statusLabels[fy.status] ?? statusLabels.open;

  const handleSetActive = () => {
    onActionError(null);
    startTransition(async () => {
      await selectFiscalYearAction(tenantId, fy.id);
      router.refresh();
    });
  };

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const handleDelete = () => {
    setDeleteError(null);
    startTransition(async () => {
      const result = await deleteFiscalYearAction(tenantId, fy.id);
      if (result.status === 'success') {
        setDeleting(false);
        router.refresh();
      } else setDeleteError(result.message ?? 'خطا در حذف');
    });
  };

  const handleClose = async () => {
    if (!await confirmAction(`دوره مالی "${fy.name}" بسته شود؟ پس از بستن، نمی‌توان سند جدید ثبت کرد.`)) return;
    onActionError(null);
    startTransition(async () => {
      const result = await closeFiscalYearAction(tenantId, fy.id);
      if (result.status === 'success') router.refresh();
      else onActionError(result.message ?? 'خطا');
    });
  };

  const handleReopen = async () => {
    if (!await confirmAction(`دوره مالی "${fy.name}" دوباره باز شود؟`)) return;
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
    <>
    {deleting && (
      <TypeToConfirmDialog
        title="حذف کامل سال مالی"
        confirmText={fy.name}
        actionLabel="حذف سال مالی و همه‌ی داده‌هایش"
        pending={pending}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => setDeleting(false)}
        description={<>سال مالی <b>«{fy.name}»</b> همراه <b>همه‌ی داده‌های این سال</b> حذف می‌شود: اسناد حسابداری، اسناد انبار، فاکتورهای فروش و خرید، دریافت و پرداخت‌ها، تراکنش‌های خزانه و صندوق، سفارش‌های تولید، دوره‌های حقوق، بودجه و قفل‌های دوره. موجودی انبار از اسناد سال‌های دیگر دوباره محاسبه می‌شود. این کار برگشت‌پذیر نیست.</>}
      />
    )}
    <tr
      className={cn(
        'border-b border-[var(--border-primary)] last:border-0 transition-colors',
        isActive
          ? 'bg-[color-mix(in_srgb,var(--color-brand-500)_5%,transparent)]'
          : 'hover:bg-[var(--bg-secondary)]'
      )}
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          {isActive && (
            <span
              className="w-1 h-5 rounded-full bg-[var(--color-brand-500)] shrink-0"
              aria-hidden
            />
          )}
          <span className="font-semibold text-[var(--text-primary)] tabular-nums text-base">
            {fy.name}
          </span>
          {isActive && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-brand-600)] bg-[color-mix(in_srgb,var(--color-brand-500)_12%,transparent)] px-2 py-0.5 rounded-full">
              <CheckCircle2 size={11} />
              فعال
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-[var(--text-secondary)] max-w-xs truncate" title={fy.description ?? undefined}>
        {fy.description || <span className="text-[var(--text-tertiary)]">—</span>}
      </td>
      <td className="px-4 py-3 text-[var(--text-secondary)] tabular-nums" dir="ltr">
        <span style={{ unicodeBidi: 'isolate' }}>{formatJalaliDate(fy.start_date)}</span>
        <span className="text-[var(--text-tertiary)] mx-1">→</span>
        <span style={{ unicodeBidi: 'isolate' }}>{formatJalaliDate(fy.end_date)}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={s.variant}>{s.label}</Badge>
          {isInProgress && (
            <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
              ({closeProgress}/۳ مرحله بستن)
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-2">
          {!isActive && (
            <button
              type="button"
              onClick={handleSetActive}
              disabled={pending}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium border border-[var(--color-brand-500)] text-[var(--color-brand-600)] hover:bg-[color-mix(in_srgb,var(--color-brand-500)_10%,transparent)] disabled:opacity-50 transition-colors"
              title="این دوره مالی را فعال کن (روی کل سیستم اعمال می‌شود)"
            >
              <CheckCircle2 size={14} />
              فعال‌سازی
            </button>
          )}

          {isClosingOrInProgress && (
            <Link href={`/tenants/${tenantId}/accounting/fiscal-years/${fy.id}/close`}>
              <Button variant="outline" size="sm" iconStart={<Sparkles size={13} />}>
                ادامه بستن
              </Button>
            </Link>
          )}

          {/* گروه آیکن‌های عملیات */}
          <div className="flex items-center rounded-md border border-[var(--border-primary)] overflow-hidden divide-x divide-x-reverse divide-[var(--border-primary)]">
            {fy.status === 'open' && !isInProgress && (
              <>
                <button
                  type="button"
                  onClick={onEdit}
                  disabled={pending}
                  className="w-8 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)] transition-colors"
                  aria-label="ویرایش"
                  title="ویرایش"
                >
                  <Edit size={14} />
                </button>
                <Link
                  href={`/tenants/${tenantId}/accounting/fiscal-years/${fy.id}/close`}
                  className="w-8 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--warning)] hover:bg-[var(--interactive-hover)] transition-colors"
                  aria-label="بستن دوره مالی"
                  title="شروع فرایند بستن دوره مالی"
                >
                  <Lock size={14} />
                </Link>
              </>
            )}
            {!isInProgress && (
              <button
                type="button"
                onClick={() => setDeleting(true)}
                disabled={pending}
                className="w-8 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)] transition-colors"
                aria-label="حذف کامل سال مالی"
                title="حذف کامل سال مالی با همه‌ی داده‌هایش"
              >
                <Trash2 size={14} />
              </button>
            )}
            {fy.status === 'closed' && (
              <Link
                href={`/tenants/${tenantId}/accounting/fiscal-years/${fy.id}/close`}
                className="w-8 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--success)] hover:bg-[var(--interactive-hover)] transition-colors"
                aria-label="بازکردن"
                title="مدیریت بستن / بازکردن دوره مالی"
              >
                <Unlock size={14} />
              </Link>
            )}
          </div>
        </div>
      </td>
    </tr>
    </>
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
  const [description, setDescription] = useState(fy.description ?? '');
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
        description: description.trim() || undefined,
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
        <Input value={description} onChange={(e) => setDescription(e.target.value)} className="h-9" placeholder="شرح (اختیاری)" />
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
