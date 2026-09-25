'use client';

import { useEffect, useState } from 'react';
import { Check, History, RotateCcw } from 'lucide-react';
import type { DraftState } from './useFormDraft';

const faDigits = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

function ago(ts: number, now: number): string {
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  if (s < 10) return 'همین حالا';
  if (s < 60) return `${faDigits(s)} ثانیه پیش`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${faDigits(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${faDigits(h)} ساعت پیش`;
  return `${faDigits(Math.floor(h / 24))} روز پیش`;
}

/**
 * DraftRestoredBanner — وقتی پیش‌نویس بازیابی شد، کاربر باید بداند چرا
 * فرم پر است، و بتواند از نو شروع کند. بدون این، فرمِ «خودبه‌خود پرشده»
 * گیج‌کننده و حتی نگران‌کننده است.
 */
export function DraftRestoredBanner({ draft }: { draft: DraftState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  if (!draft.restoredAt) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--color-brand-600)]/30 bg-[var(--color-brand-500)]/5 px-4 py-2.5 text-sm">
      <History size={16} className="shrink-0 text-[var(--color-brand-600)]" />
      <span className="min-w-0 flex-1 text-[var(--text-primary)]">
        کار نیمه‌تمام شما از {ago(draft.restoredAt, now)} بازیابی شد
      </span>
      <button
        type="button"
        onClick={() => {
          if (window.confirm('پیش‌نویس کنار گذاشته شود و فرم از نو شروع شود؟')) draft.discard();
        }}
        className="inline-flex shrink-0 items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--danger)]"
      >
        <RotateCcw size={13} />
        شروع از نو
      </button>
    </div>
  );
}

/**
 * DraftSavedIndicator — نشانگر کوچک کنار دکمه‌ی ذخیره. همان اطمینانی
 * که Google Docs با «همه‌ی تغییرات ذخیره شد» می‌دهد.
 */
export function DraftSavedIndicator({ draft }: { draft: DraftState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(t);
  }, []);

  if (!draft.savedAt) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-tertiary)]">
      <Check size={11} />
      پیش‌نویس ذخیره شد · {ago(draft.savedAt, now)}
    </span>
  );
}
