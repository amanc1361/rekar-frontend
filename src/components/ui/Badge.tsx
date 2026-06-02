import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'react';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'brand';
export type BadgeSize = 'sm' | 'md';

const variants: Record<BadgeVariant, string> = {
  default: 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] border border-[var(--border-primary)]',
  success: 'bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success-border)]',
  warning: 'bg-[var(--warning-bg)] text-[var(--warning)] border border-[var(--warning-border)]',
  danger:  'bg-[var(--danger-bg)] text-[var(--danger)] border border-[var(--danger-border)]',
  info:    'bg-[var(--info-bg)] text-[var(--info)] border border-[var(--info-border)]',
  brand:   'bg-[var(--color-brand-50)] text-[var(--color-brand-700)] border border-[var(--color-brand-200)]',
};

const sizes: Record<BadgeSize, string> = {
  sm: 'px-1.5 h-5 text-[10px] gap-1',
  md: 'px-2 h-6 text-xs gap-1.5',
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
};

export function Badge({ variant = 'default', size = 'sm', dot, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-md',
        variants[variant],
        sizes[size],
        className
      )}
      {...rest}
    >
      {dot && (
        <span className={cn(
          'w-1.5 h-1.5 rounded-full',
          variant === 'success' && 'bg-[var(--success)]',
          variant === 'warning' && 'bg-[var(--warning)]',
          variant === 'danger' && 'bg-[var(--danger)]',
          variant === 'info' && 'bg-[var(--info)]',
          variant === 'brand' && 'bg-[var(--color-brand-500)]',
          variant === 'default' && 'bg-[var(--text-tertiary)]',
        )} />
      )}
      {children}
    </span>
  );
}
