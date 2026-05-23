'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Undo2, X } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { toFa } from '@/lib/utils';
import { reverseJournalAction } from '../actions';
import type { JournalEntry } from '@/types/api';

type Props = {
  tenantId: string;
  source: JournalEntry;
  onClose: () => void;
};

/**
 * ReverseJournalDialog — برای ساخت سند معکوس
 *
 * فقط روی سند final قابل اعمال است. ردیف‌ها debit↔credit جابه‌جا می‌شوند.
 * سند معکوس همیشه draft ساخته می‌شود.
 */
export function ReverseJournalDialog({ tenantId, source, onClose }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [reversalDate, setReversalDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [reason, setReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!reason.trim()) {
      setError('علت برگشت الزامی است');
      return;
    }
    startTransition(async () => {
      const result = await reverseJournalAction(tenantId, source.id, {
        reversal_date: reversalDate,
        reason: reason.trim(),
      });
      if (result.ok && result.data) {
        router.push(`/tenants/${tenantId}/accounting/journal/${result.data.id}`);
      } else {
        setError(result.message ?? 'خطا در ساخت سند معکوس');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-[var(--bg-elevated)] rounded-lg shadow-xl border border-[var(--border-primary)] w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Undo2 size={18} />
            معکوس سند #{toFa(source.document_number)}
          </h2>
          <button type="button" onClick={onClose} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <Alert variant="warning">
            <p className="text-sm">
              این عمل سند معکوس می‌سازد (بدهکار/بستانکار جابه‌جا می‌شود) به صورت draft.
              سند اصلی تغییر نمی‌کند.
            </p>
          </Alert>

          {error && <Alert variant="danger">{error}</Alert>}

          <FormField label="تاریخ سند معکوس" required htmlFor="rev_date">
            <Input
              id="rev_date"
              type="date"
              dir="ltr"
              value={reversalDate}
              onChange={(e) => setReversalDate(e.target.value)}
              required
            />
          </FormField>

          <FormField label="علت برگشت" required htmlFor="rev_reason">
            <Input
              id="rev_reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثلاً: اشتباه در مبلغ"
              required
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-primary)]">
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              ساخت سند معکوس
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
