import { cn } from '@/lib/utils';

type SkeletonProps = {
  className?: string;
};

/** بلوک پایه‌ی اسکلتون — با انیمیشن pulse و رنگ توکن‌محور */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse bg-[var(--bg-tertiary)] rounded-md',
        className
      )}
    />
  );
}

type SkeletonTextProps = {
  lines?: number;
  className?: string;
};

/** چند خط متن اسکلتونی — خط آخر کوتاه‌تر */
export function SkeletonText({ lines = 3, className }: SkeletonTextProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn('h-3.5', i === lines - 1 ? 'w-2/3' : 'w-full')}
        />
      ))}
    </div>
  );
}

type SkeletonCardProps = {
  className?: string;
  lines?: number;
};

/** کارت اسکلتونی — برای شبکه‌های کارت و داشبورد */
export function SkeletonCard({ className, lines = 2 }: SkeletonCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      {lines > 0 && <SkeletonText lines={lines} className="mt-4" />}
    </div>
  );
}

type SkeletonTableProps = {
  rows?: number;
  columns?: number;
  className?: string;
};

/** جدول اسکلتونی — قاب و ردیف‌های هم‌ارز DataTable */
export function SkeletonTable({ rows = 6, columns = 4, className }: SkeletonTableProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-[var(--border-primary)]',
        className
      )}
    >
      <div className="flex gap-4 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 py-2.5">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      <div>
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="flex gap-4 border-b border-[var(--border-primary)] px-3 py-3 last:border-0"
          >
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton
                key={c}
                className={cn('h-3.5 flex-1', c === 0 && 'max-w-[3rem]')}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
