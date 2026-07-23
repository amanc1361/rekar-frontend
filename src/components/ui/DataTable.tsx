import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { SkeletonTable } from './Skeleton';

export type ColumnAlign = 'start' | 'center' | 'end';

export type DataTableColumn<T> = {
  /** شناسه‌ی یکتای ستون */
  key: string;
  /** عنوان سرستون */
  header: ReactNode;
  /** رندر سلول برای هر ردیف */
  render: (row: T, rowIndex: number) => ReactNode;
  /** کلاس اضافی روی سلول و سرستون */
  className?: string;
  /** ترازبندی افقی (RTL-friendly، منطقی) */
  align?: ColumnAlign;
  /** عرض ستون — مثل 'w-24' یا '120px' */
  width?: string;
  /** ستون عددی/مالی — راست‌چین منطقی + tabular-nums */
  numeric?: boolean;
};

export type DataTableDensity = 'compact' | 'comfortable';
export type DataTableLayout = 'auto' | 'fixed';

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string | number;
  /** کلیک روی ردیف — کل ردیف کلیک‌پذیر می‌شود */
  onRowClick?: (row: T, index: number) => void;
  /** ستون عملیات انتهایی برای هر ردیف */
  rowActions?: (row: T, index: number) => ReactNode;
  /** برچسب دسترس‌پذیر ستون عملیات (اجباری وقتی rowActions هست) */
  rowActionsLabel?: string;
  /** محتوای حالت خالی — معمولاً <EmptyState /> */
  empty?: ReactNode;
  /** حالت بارگذاری — اسکلتون نمایش داده می‌شود */
  loading?: boolean;
  /** ناحیه‌ی پاورقی/جمع کل زیر جدول */
  footer?: ReactNode;
  density?: DataTableDensity;
  /** سرستون چسبان هنگام اسکرول عمودی */
  stickyHeader?: boolean;
  className?: string;
  /** حداقل عرض جدول برای حفظ خوانایی و فعال‌شدن اسکرول افقی */
  minWidth?: string | number;
  tableLayout?: DataTableLayout;
  rowClassName?: (row: T, index: number) => string | undefined;
  /** برچسب دسترس‌پذیر جدول */
  caption?: string;
};

const alignClass: Record<ColumnAlign, string> = {
  start: 'text-start',
  center: 'text-center',
  end: 'text-end',
};

const densityCell: Record<DataTableDensity, string> = {
  compact: 'px-3 py-1.5',
  comfortable: 'px-3 py-2.5',
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  rowActions,
  rowActionsLabel = 'عملیات',
  empty,
  loading = false,
  footer,
  density = 'comfortable',
  stickyHeader = false,
  className,
  minWidth,
  tableLayout = 'auto',
  rowClassName,
  caption,
}: DataTableProps<T>) {
  const totalColumns = columns.length + (rowActions ? 1 : 0);

  if (loading) {
    return <SkeletonTable columns={totalColumns} className={className} />;
  }

  if (rows.length === 0 && empty) {
    return (
      <div
        className={cn(
          'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)]',
          className
        )}
      >
        {empty}
      </div>
    );
  }

  const cellPad = densityCell[density];

  const resolveAlign = (col: DataTableColumn<T>): ColumnAlign =>
    col.align ?? (col.numeric ? 'end' : 'start');

  return (
    <div
      className={cn(
        'overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)]',
        className
      )}
    >
      <table
        className={cn(
          'w-full text-sm',
          tableLayout === 'fixed' ? 'table-fixed' : 'table-auto'
        )}
        style={{ minWidth }}
      >
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead
          className={cn(
            'bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]',
            stickyHeader && 'sticky top-0 z-10'
          )}
        >
          <tr className="border-b border-[var(--border-primary)]">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  cellPad,
                  'font-medium',
                  alignClass[resolveAlign(col)],
                  col.width,
                  col.className
                )}
              >
                {col.header}
              </th>
            ))}
            {rowActions && (
              <th scope="col" className={cn(cellPad, 'text-end w-px')}>
                <span className="sr-only">{rowActionsLabel}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => {
            const clickable = !!onRowClick;
            return (
              <tr
                key={rowKey(row, rowIndex)}
                onClick={clickable ? () => onRowClick(row, rowIndex) : undefined}
                className={cn(
                  'border-b border-[var(--border-primary)] last:border-0',
                  'hover:bg-[var(--interactive-hover)] transition-colors',
                  clickable && 'cursor-pointer',
                  rowClassName?.(row, rowIndex)
                )}
              >
                {columns.map((col) => {
                  const align = resolveAlign(col);
                  return (
                    <td
                      key={col.key}
                      className={cn(
                        cellPad,
                        'text-[var(--text-primary)]',
                        alignClass[align],
                        col.numeric && 'tabular-nums',
                        col.className
                      )}
                    >
                      {col.render(row, rowIndex)}
                    </td>
                  );
                })}
                {rowActions && (
                  <td className={cn(cellPad, 'text-end whitespace-nowrap')}>
                    {rowActions(row, rowIndex)}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {footer && (
        <div className="border-t border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 py-2.5 text-sm">
          {footer}
        </div>
      )}
    </div>
  );
}
