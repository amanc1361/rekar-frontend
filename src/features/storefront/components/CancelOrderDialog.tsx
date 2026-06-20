'use client';

import { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  loading?: boolean;
};

export function CancelOrderDialog({ open, onClose, onConfirm, loading }: Props) {
  const [reason, setReason] = useState('');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 anim-fade-in"
      style={{ background: 'rgba(0,0,0,0.4)' }}
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-primary)] max-w-md w-full anim-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between p-5"
          style={{ borderBottom: '1px solid var(--border-primary)' }}
        >
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{
                background: 'var(--danger-bg)',
                color: 'var(--danger)',
              }}
            >
              <AlertCircle size={20} />
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-primary)]">لغو سفارش</h3>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                این عمل قابل بازگشت نیست. مشتری از لغو مطلع می‌شود.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            aria-label="بستن"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">
            دلیل لغو
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="مثلاً: عدم موجودی، درخواست مشتری..."
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] text-sm resize-none focus:outline-none focus:border-[var(--color-brand-600)]"
            autoFocus
          />
          <p className="text-[11px] text-[var(--text-tertiary)] mt-1">
            (اختیاری — این متن در سفارش ثبت می‌شود)
          </p>
        </div>

        <div
          className="flex justify-end gap-2 p-5"
          style={{ borderTop: '1px solid var(--border-primary)' }}
        >
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={loading}>
            انصراف
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            onClick={() => onConfirm(reason)}
            loading={loading}
            disabled={loading}
          >
            لغو سفارش
          </Button>
        </div>
      </div>
    </div>
  );
}
