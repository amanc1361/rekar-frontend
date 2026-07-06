'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, X } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { cn, toFa } from '@/lib/utils';
import { copyJournalAction } from '../actions';
import type { JournalEntry, FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  source: JournalEntry;
  fiscalYears: FiscalYearAccounting[];
  onClose: () => void;
};

/**
 * CopyJournalDialog — dialog برای کپی سند موجود
 *
 * کاربر تاریخ جدید و توضیحات (اختیاری) می‌دهد، سند جدید draft ساخته می‌شود
 * می‌تواند به همان دوره مالی یا دوره‌های قبلی کپی کند
 */
export function CopyJournalDialog({ tenantId, source, fiscalYears, onClose }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [targetFY, setTargetFY] = useState<string>(
    fiscalYears.find((f) => f.status === 'open')?.id ?? source.fiscal_year_id
  );
  const [newDate, setNewDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [newDesc, setNewDesc] = useState<string>('');
  const [copyRef, setCopyRef] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await copyJournalAction(tenantId, source.id, {
        target_fiscal_year_id: targetFY,
        new_entry_date: newDate,
        new_description: newDesc || undefined,
        copy_reference: copyRef,
      });
      if (result.ok && result.data) {
        router.push(`/tenants/${tenantId}/accounting/journal/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا در کپی سند');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-[var(--bg-elevated)] rounded-lg shadow-xl border border-[var(--border-primary)] w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Copy size={18} />
            کپی سند #{toFa(source.document_number)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <FormField label="دوره مالی مقصد" required htmlFor="copy_fy">
            <select
              id="copy_fy"
              value={targetFY}
              onChange={(e) => setTargetFY(e.target.value)}
              className={cn(
                'h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
                'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
              )}
            >
              {fiscalYears.map((fy) => (
                <option key={fy.id} value={fy.id}>
                  {fy.name} {fy.status !== 'open' && '(' + fy.status + ')'}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="تاریخ سند جدید" required htmlFor="copy_date">
            <Input
              id="copy_date"
              type="date"
              dir="ltr"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              required
            />
          </FormField>

          <FormField label="شرح جدید" htmlFor="copy_desc" hint="خالی بگذارید تا از سند اصلی کپی شود">
            <Input
              id="copy_desc"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={source.description + ' (کپی)'}
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={copyRef}
              onChange={(e) => setCopyRef(e.target.checked)}
              className="w-4 h-4"
            />
            کپی شماره عطف نیز
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-primary)]">
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              کپی سند
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
