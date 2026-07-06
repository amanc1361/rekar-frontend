'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { X, AlertTriangle, Trash2 } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { softDeleteJournalAction } from '@/features/accounting/actions';
import type { JournalEntry } from '@/types/api';
import { toFa } from '@/lib/utils';

type Props = {
  tenantId: string;
  entry: JournalEntry;
  onClose: () => void;
  onDeleted?: () => void;
};

export function SoftDeleteJournalDialog({ tenantId, entry, onClose, onDeleted }: Props) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    setError(null);
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setError('دلیل حذف باید حداقل ۵ کاراکتر باشد');
      return;
    }
    startTransition(async () => {
      const r = await softDeleteJournalAction(tenantId, entry.id, trimmed);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      if (onDeleted) onDeleted();
      onClose();
      router.push(`/tenants/${tenantId}/accounting/journal`);
      router.refresh();
    });
  };

  const isFinal = entry.status === 'final';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-[var(--bg-primary)] rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-primary)]">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Trash2 size={18} className="text-[var(--danger)]" />
            حذف سند #{toFa(entry.document_number)}
          </h2>
          <Button variant="ghost" size="sm" iconStart={<X size={16} />} onClick={onClose}>
            بستن
          </Button>
        </div>

        <div className="p-5 space-y-4">
          {isFinal && (
            <Alert variant="warning">
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold mb-1">⚠️ این سند دائم شده است</p>
                  <p>
                    حذف سند دائم در حسابرسی نقطه ضعف محسوب می‌شود. توصیه می‌کنیم
                    به‌جای حذف، از <strong>سند معکوس</strong> استفاده کنید.
                  </p>
                </div>
              </div>
            </Alert>
          )}

          <div className="text-sm text-[var(--text-secondary)] leading-relaxed">
            <p>
              این سند <span className="font-semibold">به‌صورت نرم حذف می‌شود</span> — یعنی
              از گزارش‌ها و دفاتر مخفی خواهد شد ولی فیزیکاً پاک نمی‌شود.
            </p>
            <p className="mt-2">
              توسط ادمین قابل بازیابی است.
            </p>
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1.5">
              دلیل حذف <span className="text-[var(--danger)]">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              disabled={pending}
              placeholder="مثلاً: ثبت اشتباه به دلیل خطای دستی در مبلغ"
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[var(--text-primary)] resize-none"
            />
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              حداقل ۵ کاراکتر. این دلیل در audit log ذخیره می‌شود.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            انصراف
          </Button>
          <Button variant="danger" onClick={handleSubmit} loading={pending}>
            تأیید حذف
          </Button>
        </div>
      </div>
    </div>
  );
}
