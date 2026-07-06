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

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  onClose: () => void;
};

/**
 * AggregationDialog — ادغام چندین سند دائم به یک سند خلاصه
 *
 * کاربر:
 *   - دوره (روزانه / هفتگی / ماهانه)
 *   - بازه تاریخی
 *   - شرح برای سند ادغامی
 *
 * نتیجه: یک سند draft با مجموع‌های ادغام شده، مرجع به اسناد اصلی نگه داشته می‌شود
 */
export function AggregationDialog({ tenantId, fiscalYears, onClose }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const [fiscalYearId, setFiscalYearId] = useState<string>(activeFY?.id ?? fiscalYears[0]?.id ?? '');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const today = new Date();
  const monthAgo = new Date();
  monthAgo.setDate(today.getDate() - 30);
  const [fromDate, setFromDate] = useState<string>(monthAgo.toISOString().slice(0, 10));
  const [toDate, setToDate] = useState<string>(today.toISOString().slice(0, 10));
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!description.trim()) {
      setError('شرح سند ادغامی الزامی است');
      return;
    }

    startTransition(async () => {
      const result = await aggregateEntriesAction(tenantId, {
        fiscal_year_id: fiscalYearId,
        from_date: fromDate,
        to_date: toDate,
        period,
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
              همه‌ی سندهای دائم در بازه‌ی انتخاب شده در یک سند ادغامی خلاصه می‌شوند.
              سندهای اصلی پاک نمی‌شوند ولی نمی‌توان دوباره آن‌ها را ادغام کرد.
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

          <div className="grid grid-cols-2 gap-3">
            <FormField label="از تاریخ" required htmlFor="agg_from">
              <Input id="agg_from" type="date" dir="ltr" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required />
            </FormField>
            <FormField label="تا تاریخ" required htmlFor="agg_to">
              <Input id="agg_to" type="date" dir="ltr" value={toDate} onChange={(e) => setToDate(e.target.value)} required />
            </FormField>
          </div>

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
