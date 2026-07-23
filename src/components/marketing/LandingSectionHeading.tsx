import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type LandingSectionHeadingProps = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: 'center' | 'start';
  aside?: ReactNode;
  className?: string;
};

export function LandingSectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  aside,
  className,
}: LandingSectionHeadingProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        align === 'center'
          ? 'mx-auto max-w-2xl items-center text-center'
          : 'max-w-2xl items-start text-start',
        className
      )}
    >
      <div
        className={cn(
          'flex flex-col gap-4',
          align === 'center' ? 'items-center' : 'items-start'
        )}
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-brand-500)]/15 bg-[color-mix(in_oklch,var(--color-brand-500)_7%,var(--bg-elevated))] px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-600)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-brand-500)]" />
          {eyebrow}
        </span>
        <div className="space-y-3">
          <h2 className="text-3xl font-black leading-tight tracking-[-0.025em] text-[var(--text-primary)] md:text-4xl">
            {title}
          </h2>
          {description && (
            <p className="text-sm leading-7 text-[var(--text-secondary)] md:text-base md:leading-8">
              {description}
            </p>
          )}
        </div>
      </div>
      {aside}
    </div>
  );
}
