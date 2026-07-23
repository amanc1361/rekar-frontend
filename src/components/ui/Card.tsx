import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'react';

export type CardVariant = 'default' | 'muted' | 'elevated' | 'interactive';

const cardVariants: Record<CardVariant, string> = {
  default: 'bg-[var(--bg-elevated)] border border-[var(--border-primary)]',
  muted: 'bg-[var(--bg-secondary)] border border-[var(--border-primary)]',
  elevated: 'bg-[var(--bg-elevated)] border border-[var(--border-primary)] shadow-md',
  interactive:
    'bg-[var(--bg-elevated)] border border-[var(--border-primary)] cursor-pointer hover:border-[var(--border-secondary)] hover:shadow-md',
};

type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
};

export function Card({ variant = 'default', className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl transition-all',
        cardVariants[variant],
        className
      )}
      {...rest}
    />
  );
}

export function CardHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('p-6 border-b border-[var(--border-primary)]', className)}
      {...rest}
    />
  );
}

export function CardTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'text-base font-semibold text-[var(--text-primary)] leading-tight tracking-tight',
        className
      )}
      {...rest}
    />
  );
}

export function CardDescription({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-sm text-[var(--text-secondary)] mt-1 leading-relaxed', className)}
      {...rest}
    />
  );
}

export function CardContent({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6', className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('p-6 border-t border-[var(--border-primary)] flex items-center', className)}
      {...rest}
    />
  );
}
