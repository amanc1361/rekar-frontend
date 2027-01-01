'use client';

import { useState } from 'react';
import { startSupportAction } from './actions';
import type { SupportMode } from './mode';

export function SupportButton({
  id,
  name,
  disabled,
}: {
  id: string;
  name: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<SupportMode>('read_only');
  const [writeReason, setWriteReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="whitespace-nowrap text-xs text-[var(--color-brand-600)] disabled:opacity-40"
      >
        ورود پشتیبانی
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ورود پشتیبانی"
        >
          <form
            className="w-full max-w-md space-y-4 rounded-xl bg-[var(--bg-primary)] p-6 text-sm"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              try {
                const result = await startSupportAction(id, reason, mode, writeReason);
                if (result?.error) setError(result.error);
              } finally {
                setBusy(false);
              }
            }}
          >
            <h2 className="font-bold">ورود پشتیبانی به حساب {name}</h2>
            <p>
              نشست فقط‌خواندنی ۳۰ دقیقه و نشست نوشتنی ۱۵ دقیقه اعتبار دارد و ورود و خروج کاربر را تغییر نمی‌دهد.
              حالت پیش‌فرض فقط‌خواندنی است؛ در این حالت اطلاعات کاربر دیده می‌شود ولی
              تغییری روی آن ثبت نمی‌شود.
            </p>
            <p>
              در تب‌های این مرورگر نیز حساب پشتیبانی فعال می‌شود. برای بررسی هم‌زمان چند
              حساب از پروفایل مرورگر جدا استفاده کنید.
            </p>

            <fieldset className="space-y-2">
              <legend className="font-medium">حالت نشست پشتیبانی</legend>
              <label className="flex items-start gap-2 rounded-lg border border-[var(--border-primary)] p-3">
                <input
                  type="radio"
                  name="support-mode"
                  value="read_only"
                  checked={mode === 'read_only'}
                  onChange={() => setMode('read_only')}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">فقط‌خواندنی (پیشنهادی)</span>
                  <span className="block text-xs text-[var(--text-tertiary)]">
                    مشاهده‌ی اطلاعات بدون امکان تغییر، حذف یا ثبت سند.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 rounded-lg border border-[var(--border-primary)] p-3">
                <input
                  type="radio"
                  name="support-mode"
                  value="write"
                  checked={mode === 'write'}
                  onChange={() => setMode('write')}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">نوشتنی</span>
                  <span className="block text-xs text-[var(--text-tertiary)]">
                    عملیات با دسترسی‌های همین کاربر روی اطلاعات واقعی انجام می‌شود؛ فقط
                    وقتی برای رفع مشکل لازم است انتخاب کنید.
                  </span>
                </span>
              </label>
            </fieldset>

            <label className="block">
              دلیل ورود یا شماره تیکت
              <textarea
                autoFocus
                required
                minLength={5}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-2 w-full rounded border p-2"
              />
            </label>
            {mode === 'write' && (
              <label className="block">
                دلیل جداگانه‌ی نوشتنی‌بودن نشست
                <textarea
                  required
                  minLength={5}
                  maxLength={500}
                  value={writeReason}
                  onChange={(e) => setWriteReason(e.target.value)}
                  placeholder="دقیقاً چه تغییری روی اطلاعات کاربر لازم است؟"
                  className="mt-2 w-full rounded border p-2"
                />
                <span className="mt-1 block text-xs text-[var(--text-tertiary)]">
                  نشست نوشتنی ۱۵ دقیقه اعتبار دارد و این دلیل جداگانه ثبت می‌شود.
                </span>
              </label>
            )}
            {error && (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            )}
            <div className="flex gap-4">
              <button disabled={busy} type="submit">
                {busy ? 'در حال ورود…' : mode === 'read_only' ? 'ورود فقط‌خواندنی' : 'ورود نوشتنی'}
              </button>
              <button type="button" disabled={busy} onClick={() => setOpen(false)}>
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
