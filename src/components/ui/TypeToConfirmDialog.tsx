'use client';

import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button';

/**
 * دیالوگ تأیید با تایپ نام — برای حذف‌های بزرگ و برگشت‌ناپذیر (شرکت، سال
 * مالی). دکمه‌ی حذف فقط وقتی فعال است که نام دقیق تایپ شده باشد.
 */
export function TypeToConfirmDialog({ title, description, confirmText, actionLabel, pending, error, onConfirm, onClose }: {
  title: string;
  description: React.ReactNode;
  /** متنی که کاربر باید دقیقاً تایپ کند (مثلاً نام شرکت) */
  confirmText: string;
  actionLabel: string;
  pending?: boolean;
  error?: string | null;
  onConfirm: (typed: string) => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState('');
  const ok = typed.trim() === confirmText.trim();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={() => !pending && onClose()}>
      <div role="alertdialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-elevated)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--danger)]"><AlertTriangle size={18} /> {title}</h2>
          <button type="button" onClick={onClose} disabled={pending} aria-label="بستن" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"><X size={18} /></button>
        </div>
        <div className="space-y-4 p-5 text-sm">
          <div className="leading-relaxed text-[var(--text-secondary)]">{description}</div>
          <label className="block space-y-1.5">
            <span>برای تأیید، <b className="text-[var(--text-primary)]">«{confirmText}»</b> را تایپ کنید:</span>
            <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && ok && !pending && onConfirm(typed)}
              className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 outline-none focus:border-[var(--danger)]" />
          </label>
          {error && <p className="rounded-md bg-[var(--danger)]/10 px-3 py-2 text-[var(--danger)]">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
            <Button type="button" variant="danger" disabled={!ok} loading={pending} onClick={() => onConfirm(typed)}>{actionLabel}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
