'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { toFa } from '@/lib/utils';

type PaginationProps = {
  /** شماره صفحه‌ی فعلی (از ۱) */
  page: number;
  /** تعداد در هر صفحه */
  perPage: number;
  /** کل رکوردها */
  total: number;
  /** نام پارامتر URL (پیش‌فرض: page) */
  paramName?: string;
};

/**
 * Pagination — کامپوننت صفحه‌بندی مشترک مبتنی بر URL.
 * شماره‌ی صفحه را در searchParams ذخیره می‌کند تا با Server Component ها کار کند.
 */
export function Pagination({ page, perPage, total, paramName = 'page' }: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  if (total <= perPage) return null; // صفحه‌بندی لازم نیست

  const go = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (p <= 1) params.delete(paramName);
    else params.set(paramName, String(p));
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  // محدوده‌ی شماره صفحات نمایش‌داده‌شده (حداکثر ۵ دور صفحه‌ی فعلی)
  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  const end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  const pages: number[] = [];
  for (let p = start; p <= end; p++) pages.push(p);

  const btnBase =
    'inline-flex items-center justify-center min-w-9 h-9 px-2 rounded-lg text-sm border transition';
  const btnIdle =
    'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]';
  const btnActive =
    'bg-[var(--accent)] text-[var(--text-on-brand)] border-transparent font-medium';
  const btnDisabled = 'opacity-40 cursor-not-allowed';

  return (
    <div className="flex items-center justify-between gap-3 flex-wrap pt-4 no-print">
      <div className="text-sm text-[var(--text-tertiary)]">
        نمایش {toFa(from)}–{toFa(to)} از {toFa(total)} رکورد
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          className={`${btnBase} ${page <= 1 ? `${btnIdle} ${btnDisabled}` : btnIdle}`}
          aria-label="صفحه قبل"
        >
          <ChevronRight size={16} />
        </button>

        {start > 1 && (
          <>
            <button type="button" onClick={() => go(1)} className={`${btnBase} ${btnIdle}`}>{toFa(1)}</button>
            {start > 2 && <span className="px-1 text-[var(--text-tertiary)]">…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => go(p)}
            className={`${btnBase} ${p === page ? btnActive : btnIdle}`}
          >
            {toFa(p)}
          </button>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="px-1 text-[var(--text-tertiary)]">…</span>}
            <button type="button" onClick={() => go(totalPages)} className={`${btnBase} ${btnIdle}`}>{toFa(totalPages)}</button>
          </>
        )}

        <button
          type="button"
          onClick={() => go(page + 1)}
          disabled={page >= totalPages}
          className={`${btnBase} ${page >= totalPages ? `${btnIdle} ${btnDisabled}` : btnIdle}`}
          aria-label="صفحه بعد"
        >
          <ChevronLeft size={16} />
        </button>
      </div>
    </div>
  );
}
