import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

type TableToolbarProps = {
  title?: string;
  description?: string;
  /** اسلات جستجو — معمولاً یک <Input /> */
  search?: ReactNode;
  /** اسلات فیلترها — چند <Select /> یا دکمه */
  filters?: ReactNode;
  /** اسلات عملیات — دکمه‌های سمت مقابل عنوان */
  actions?: ReactNode;
  /** تعداد نتایج — مثل "۱۲ از ۳۴ سند" */
  resultCount?: ReactNode;
  className?: string;
};

export function TableToolbar({
  title,
  description,
  search,
  filters,
  actions,
  resultCount,
  className,
}: TableToolbarProps) {
  const hasHeader = title || description || actions;
  const hasControls = search || filters || resultCount != null;

  return (
    <div className={cn('space-y-3', className)}>
      {hasHeader && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h2 className="text-base font-semibold text-[var(--text-primary)] tracking-tight">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}

      {hasControls && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {search && <div className="md:flex-1 md:min-w-0">{search}</div>}
          {filters && (
            <div className="flex flex-wrap items-center gap-2">{filters}</div>
          )}
          {resultCount != null && (
            <div className="text-xs text-[var(--text-tertiary)] tabular-nums md:ms-auto shrink-0">
              {resultCount}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
