'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Layers, X } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { aggregateEntriesAction } from '../actions';
import type { FiscalYearAccounting } from '@/types/api';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  /** اسناد انتخاب‌شده در فهرست — حالت «انتخاب‌شده» */
  selectedEntryIds?: string[];
  selectedFiscalYearId?: string;
  initialStatus?: 'draft' | 'temp' | 'final';
  onClose: () => void;
};

/**
 * AggregationDialog — ادغام برگشت‌پذیر اسناد هم‌وضعیت
 *
 * کاربر:
 *   - دوره (روزانه / هفتگی / ماهانه)
 *   - بازه تاریخی
 *   - شرح برای سند ادغامی
 *
 * نتیجه: سند جایگزین با وضعیت اسناد مرجع و قابلیت بازگردانی
 */
export function AggregationDialog({ tenantId, fiscalYears, selectedEntryIds, selectedFiscalYearId, initialStatus = 'final', onClose }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fiscalYearId, setFiscalYearId] = useState<string>(selectedFiscalYearId ?? activeFY?.id ?? fiscalYears[0]?.id ?? '');
  // سه حالت انتخاب: بازه‌ی تاریخ، بازه‌ی شماره سند، اسناد انتخاب‌شده در فهرست
  const hasSelection = (selectedEntryIds?.length ?? 0) > 0;
  const [mode, setMode] = useState<'date' | 'number' | 'selected'>(hasSelection ? 'selected' : 'date');
  const [fromNumber, setFromNumber] = useState('');
  const [toNumber, setToNumber] = useState('');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const today = new Date();
  const monthAgo = new Date();
  monthAgo.setDate(today.getDate() - 30);
  const [fromDate, setFromDate] = useState<string>(monthAgo.toISOString().slice(0, 10));
  const [toDate, setToDate] = useState<string>(today.toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [entryStatus,setEntryStatus]=useState(initialStatus);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!description.trim()) {
      setError('شرح سند ادغامی الزامی است');
      return;
    }
    const from = Number(fromNumber), to = Number(toNumber);
    if (mode === 'number' && (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from)) {
      setError('بازه‌ی شماره سند را درست وارد کنید (از ≤ تا)');
      return;
    }

    startTransition(async () => {
      const result = await aggregateEntriesAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        status: entryStatus,
        ...(mode === 'date' ? { from_date: fromDate, to_date: toDate } : {}),
        ...(mode === 'number' ? { from_number: from, to_number: to } : {}),
        ...(mode === 'selected' ? { entry_ids: selectedEntryIds } : {}),
        period: mode === 'date' ? period : 'daily',
        description: description.trim(),
      });
      if (result.ok && result.data) {
        setSuccess(result.message ?? 'ادغام با موفقیت انجام شد');
        setTimeout(() => {
          router.push(`/tenants/${tenantId}/accounting/journal/${result.data!.id}`);
        }, 1200);
      } else {
        setError(result.message ?? 'خطا در ادغام');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-[var(--bg-elevated)] rounded-lg shadow-xl border border-[var(--border-primary)] w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Layers size={18} />
            ادغام اسناد
          </h2>
          <button type="button" onClick={onClose} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <Alert variant="info">
            <p className="text-xs">
              اسناد پیش‌نویس، موقت یا دائمِ هم‌وضعیت در یک سند با همان وضعیت ادغام می‌شوند.
              اسناد مرجع از فهرست و گزارش‌ها حذف می‌شوند. با «بازگردانی ادغام» در صفحه سند حاصل، اسناد قبلی با جزئیات اصلی برمی‌گردند.
            </p>
          </Alert>

          {error && <Alert variant="danger">{error}</Alert>}
          {success && <Alert variant="success">{success}</Alert>}

          <FormField label="دوره مالی" required htmlFor="agg_fy">
            <select
              id="agg_fy"
              value={fiscalYearId}
              onChange={(e) => setFiscalYearId(e.target.value)}
              className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              {fiscalYears.map((fy) => (
                <option key={fy.id} value={fy.id}>{fy.name}</option>
              ))}
            </select>
          </FormField>

          <div className="grid grid-cols-3 gap-1 rounded-md bg-[var(--bg-secondary)] p-1" role="tablist" aria-label="روش انتخاب اسناد">
            {([
              ['date', 'بازه‌ی تاریخ'],
              ['number', 'بازه‌ی شماره'],
              ['selected', hasSelection ? `انتخاب‌شده (${(selectedEntryIds?.length ?? 0).toLocaleString('fa-IR')})` : 'انتخاب‌شده'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                disabled={key === 'selected' && !hasSelection}
                title={key === 'selected' && !hasSelection ? 'ابتدا اسناد را در فهرست تیک بزنید' : undefined}
                onClick={() => setMode(key)}
                className={cn(
                  'h-9 rounded text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                  mode === key ? 'bg-[var(--bg-primary)] font-medium text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'date' && (
          <FormField label="نوع دوره" required htmlFor="agg_period">
            <select
              id="agg_period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}
              className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="daily">روزانه</option>
              <option value="weekly">هفتگی</option>
              <option value="monthly">ماهانه</option>
            </select>
          </FormField>

          )}

          {mode === 'date' && (
          <div className="grid grid-cols-2 gap-3">
            <FormField label="از تاریخ" required htmlFor="agg_from">
              <JalaliDateInput id="agg_from" value={fromDate} onChange={(isoDate) => setFromDate(isoDate)} required />
            </FormField>
            <FormField label="تا تاریخ" required htmlFor="agg_to">
              <JalaliDateInput id="agg_to" value={toDate} onChange={(isoDate) => setToDate(isoDate)} required />
            </FormField>
          </div>
          )}

          {mode === 'number' && (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="از شماره سند" required htmlFor="agg_from_no">
                <Input id="agg_from_no" type="number" dir="ltr" min={1} value={fromNumber} onChange={(e) => setFromNumber(e.target.value)} />
              </FormField>
              <FormField label="تا شماره سند" required htmlFor="agg_to_no">
                <Input id="agg_to_no" type="number" dir="ltr" min={1} value={toNumber} onChange={(e) => setToNumber(e.target.value)} />
              </FormField>
            </div>
          )}

          {mode === 'selected' && (
            <p className="rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-sm text-[var(--text-secondary)]">
              {(selectedEntryIds?.length ?? 0).toLocaleString('fa-IR')} سند انتخاب‌شده در فهرست ادغام می‌شوند. اسناد باید هم‌وضعیت و متعلق به یک دوره مالی باز باشند.
            </p>
          )}

          {mode !== 'selected' && <FormField label="وضعیت اسناد" htmlFor="agg_status">
            <select id="agg_status" value={entryStatus} onChange={(e) => setEntryStatus(e.target.value as typeof entryStatus)}
              className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
              <option value="draft">پیش‌نویس</option><option value="temp">موقت</option><option value="final">دائم</option>
            </select>
          </FormField>}
          <FormField label="شرح سند ادغامی" required htmlFor="agg_desc">
            <Input id="agg_desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="ادغام فروش روز ۱۴۰۳/۰۱/۱۵" required />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-primary)]">
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              اجرای ادغام
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
