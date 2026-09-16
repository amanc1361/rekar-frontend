'use client';

import { useEffect, useState } from 'react';
import { Keyboard, X } from 'lucide-react';

/**
 * KeyboardHelpOverlay — راهنمای کلیدهای میانبر.
 * با Ctrl+/ (یا Shift+? در ورودی‌های غیرمتنی) باز/بسته می‌شود؛ Esc می‌بندد.
 * mount سراسری در app/layout.tsx.
 */

type Row = { keys: string[]; label: string };
type Group = { title: string; rows: Row[] };

const GROUPS: Group[] = [
  {
    title: 'ناوبری در جدول ردیف‌ها (فاکتور، سند، انبار)',
    rows: [
      { keys: ['Enter'], label: 'سلول بعدی — در آخرین ستون به ردیف بعد؛ در آخرین ردیف، ردیف جدید می‌سازد' },
      { keys: ['↑', '↓'], label: 'همان ستون در ردیف بالا/پایین' },
      { keys: ['←', '→'], label: 'ستون مجاور (در ابتدا/انتهای متن)' },
      { keys: ['Ctrl', 'Delete'], label: 'حذف ردیف فعلی' },
      { keys: ['Backspace'], label: 'پاک‌کردن کالا/حساب انتخاب‌شده و جستجوی دوباره' },
    ],
  },
  {
    title: 'انتخابگر کالا / حساب',
    rows: [
      { keys: ['↑', '↓'], label: 'حرکت بین نتایج جستجو' },
      { keys: ['Enter'], label: 'انتخاب نتیجه و رفتن به سلول بعد' },
      { keys: ['Esc'], label: 'بستن لیست' },
    ],
  },
  {
    title: 'فرم‌ها',
    rows: [
      { keys: ['Enter'], label: 'فیلد بعدی (هرگز فرم را ثبت نمی‌کند)' },
      { keys: ['Ctrl', 'Enter'], label: 'ثبت فرم' },
      { keys: ['↓'], label: 'در منوی کشویی: گزینه‌ی بعدی' },
    ],
  },
  {
    title: 'عملیات صفحه',
    rows: [
      { keys: ['F1'], label: 'چاپ' },
      { keys: ['F2'], label: 'جدید' },
      { keys: ['F3'], label: 'ذخیره' },
      { keys: ['F4'], label: 'حذف' },
      { keys: ['F5'], label: 'کپی / رونوشت' },
      { keys: ['F6'], label: 'ویرایش' },
      { keys: ['Ctrl', 'K'], label: 'جستجوی سراسری (پالت فرمان)' },
      { keys: ['Ctrl', '/'], label: 'این راهنما' },
    ],
  },
];

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[11px] font-mono text-[var(--text-primary)] shadow-[inset_0_-1px_0_var(--border-primary)]">
      {children}
    </kbd>
  );
}

export function KeyboardHelpOverlay() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      const inText = !!t && (t.matches('input, textarea, [contenteditable="true"]'));

      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (!inText && e.key === '?' ) {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="راهنمای کلیدهای میانبر"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-primary)]">
          <div className="flex items-center gap-2">
            <Keyboard size={18} className="text-[var(--color-brand-600)]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">کلیدهای میانبر</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
            aria-label="بستن"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
          {GROUPS.map((g) => (
            <section key={g.title}>
              <h3 className="text-xs font-semibold text-[var(--text-tertiary)] mb-2">{g.title}</h3>
              <ul className="space-y-2">
                {g.rows.map((r, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <span className="flex items-center gap-1 shrink-0" dir="ltr">
                      {r.keys.map((k, j) => (
                        <span key={j} className="flex items-center gap-1">
                          {j > 0 && <span className="text-[var(--text-tertiary)] text-xs">+</span>}
                          <Kbd>{k}</Kbd>
                        </span>
                      ))}
                    </span>
                    <span className="text-[var(--text-secondary)] leading-6">{r.label}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-primary)] text-xs text-[var(--text-tertiary)]">
          برای بستن Esc بزنید یا بیرون پنجره کلیک کنید.
        </div>
      </div>
    </div>
  );
}
