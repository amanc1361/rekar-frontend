import { cn } from '@/lib/utils';
import { Filter, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

type FilterBarColumns = 2 | 3 | 4 | 5 | 6;

const gridCols: Record<FilterBarColumns, string> = {
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
  5: 'md:grid-cols-5',
  6: 'md:grid-cols-6',
};

type FilterBarProps = {
  children: ReactNode;
  /** تعداد ستون‌های شبکه در دسکتاپ */
  columns?: FilterBarColumns;
  /** بازنشانی فیلترها */
  onReset?: () => void;
  resetLabel?: string;
  /** اعمال/جستجو */
  onSubmit?: () => void;
  submitLabel?: string;
  submitting?: boolean;
  className?: string;
};

export function FilterBar({
  children,
  columns = 4,
  onReset,
  resetLabel = 'بازنشانی',
  onSubmit,
  submitLabel = 'اعمال',
  submitting = false,
  className,
}: FilterBarProps) {
  const hasActions = onReset || onSubmit;

  return (
    <div
      className={cn(
        'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3',
        className
      )}
    >
      <div className={cn('grid grid-cols-1 gap-3 items-end', gridCols[columns])}>
        {children}
      </div>
      {hasActions && (
        <div className="mt-3 flex items-center justify-end gap-2">
          {onReset && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              iconStart={<RotateCcw size={14} />}
            >
              {resetLabel}
            </Button>
          )}
          {onSubmit && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onSubmit}
              loading={submitting}
              iconStart={<Filter size={14} />}
            >
              {submitLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
