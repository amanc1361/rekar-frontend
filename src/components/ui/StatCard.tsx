import { cn } from '@/lib/utils';
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from './Card';

export type StatCardVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'brand';

export type StatCardTrend = {
  value: string;
  direction?: 'up' | 'down' | 'neutral';
};

export type StatCardProps = {
  label: string;
  value: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  trend?: StatCardTrend;
  variant?: StatCardVariant;
  className?: string;
};

const iconStyles: Record<StatCardVariant, string> = {
  neutral: 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]',
  success: 'bg-[var(--success-bg)] text-[var(--success)]',
  warning: 'bg-[var(--warning-bg)] text-[var(--warning)]',
  danger: 'bg-[var(--danger-bg)] text-[var(--danger)]',
  info: 'bg-[var(--info-bg)] text-[var(--info)]',
  brand: 'bg-[var(--color-brand-50)] text-[var(--color-brand-700)]',
};

const trendStyles: Record<NonNullable<StatCardTrend['direction']>, string> = {
  up: 'text-[var(--success)]',
  down: 'text-[var(--danger)]',
  neutral: 'text-[var(--text-tertiary)]',
};

export function StatCard({
  label,
  value,
  description,
  icon: Icon,
  trend,
  variant = 'neutral',
  className,
}: StatCardProps) {
  const direction = trend?.direction ?? 'neutral';
  const TrendIcon = direction === 'down' ? ArrowDownRight : ArrowUpRight;

  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-[var(--text-tertiary)]">{label}</p>
        {Icon && (
          <div
            className={cn(
              'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
              iconStyles[variant]
            )}
          >
            <Icon size={18} />
          </div>
        )}
      </div>
      <p className="mt-2 text-2xl font-bold text-[var(--text-primary)] tracking-tight tabular-nums">
        {value}
      </p>
      {(trend || description != null) && (
        <div className="mt-1.5 flex items-center gap-2">
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
                trendStyles[direction]
              )}
            >
              {direction !== 'neutral' && <TrendIcon size={13} />}
              {trend.value}
            </span>
          )}
          {description != null && (
            <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {description}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}
