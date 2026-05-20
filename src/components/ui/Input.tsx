import { cn } from '@/lib/utils';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  error?: boolean;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  wrapperClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { error, iconStart, iconEnd, className, wrapperClassName, ...rest },
  ref
) {
  const baseClasses = cn(
    'h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
    'text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]',
    'transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50',
    'focus:outline-none',
    error
      ? 'border-[var(--danger)] focus:ring-2 focus:ring-[var(--danger)]/20 focus:border-[var(--danger)]'
      : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] focus:border-[var(--color-brand-500)] focus:ring-2 focus:ring-[var(--color-brand-500)]/15',
    !!iconStart && 'ps-10',
    !!iconEnd && 'pe-10',
    className
  );

  if (iconStart || iconEnd) {
    return (
      <div className={cn('relative', wrapperClassName)}>
        {iconStart && (
          <span className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] flex items-center justify-center pointer-events-none">
            {iconStart}
          </span>
        )}
        <input ref={ref} className={baseClasses} {...rest} />
        {iconEnd && (
          <span className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] flex items-center justify-center">
            {iconEnd}
          </span>
        )}
      </div>
    );
  }

  return <input ref={ref} className={baseClasses} {...rest} />;
});
