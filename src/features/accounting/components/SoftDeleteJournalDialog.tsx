'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { X, AlertTriangle, Trash2 } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { softDeleteJournalAction } from '@/features/accounting/actions';
import { autoVoucherWarning, isAutoVoucher } from '@/features/accounting/components/autoVoucher';
import type { JournalEntry } from '@/types/api';
import { toFa } from '@/lib/utils';

const RENUMBER_PREF_KEY = 'rekar:renumberAfterDelete';

type Props = {
  tenantId: string;
  entry: JournalEntry;
  onClose: () => void;
  onDeleted?: () => void;
};

export function SoftDeleteJournalDialog({ tenantId, entry, onClose, onDeleted }: Props) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [renumber, setRenumber] = useState(true);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // ترجیح کاربر برای «شماره‌گذاری از نو پس از حذف» را به خاطر می‌سپاریم
  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(RENUMBER_PREF_KEY) : null;
    if (saved !== null) setRenumber(saved === '1');
  }, []);

  const toggleRenumber = (v: boolean) => {
    setRenumber(v);
    try { window.localStorage.setItem(RENUMBER_PREF_KEY, v ? '1' : '0'); } catch { /* ignore */ }
  };

  const handleSubmit = () => {
    setError(null);
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setError('دلیل حذف باید حداقل ۵ کاراکتر باشد');
      return;
    }
    startTransition(async () => {
      const r = await softDeleteJournalAction(tenantId, entry.id, trimmed, renumber, isAutoVoucher(entry));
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
          {isAutoVoucher(entry) && <Alert variant="danger">{autoVoucherWarning('حذف')}</Alert>}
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

          <label className="flex items-start gap-2.5 p-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={renumber}
              disabled={pending}
              onChange={(e) => toggleRenumber(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--text-primary)]"
            />
            <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <span className="font-semibold text-[var(--text-primary)]">پس از حذف، شماره‌گذاری اسناد از نو انجام شود</span>
              <br />
              شماره سند اسناد پیش‌نویس و موقت به‌صورت پیوسته (بدون گپ) بازچینی می‌شود تا شماره سندِ حذف‌شده جا نماند. اسناد دائم تغییر نمی‌کنند.
            </span>
          </label>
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
