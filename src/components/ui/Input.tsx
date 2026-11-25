'use client';

import { cn } from '@/lib/utils';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import {
  forwardRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';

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
  const [localDate, setLocalDate] = useState(typeof rest.defaultValue === 'string' ? rest.defaultValue : '');
  if (rest.type === 'date') {
    const value = typeof rest.value === 'string' ? rest.value : localDate;
    const min = typeof rest.min === 'string' ? rest.min : undefined;
    const max = typeof rest.max === 'string' ? rest.max : undefined;

    return (
      <JalaliDateInput
        aria-label={rest['aria-label']}
        id={rest.id}
        name={rest.name}
        value={value}
        onChange={(nextValue) => {
          if (rest.value === undefined) setLocalDate(nextValue);
          const event = {
            target: { value: nextValue, name: rest.name, id: rest.id },
            currentTarget: { value: nextValue, name: rest.name, id: rest.id },
          } as ChangeEvent<HTMLInputElement>;
          rest.onChange?.(event);
        }}
        min={min}
        max={max}
        required={rest.required}
        disabled={rest.disabled}
        error={error}
        placeholder={rest.placeholder}
        className={wrapperClassName ?? className}
      />
    );
  }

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
        <input
          ref={ref}
          className={baseClasses}
          aria-invalid={error || undefined}
          {...rest}
        />
        {iconEnd && (
          <span className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] flex items-center justify-center">
            {iconEnd}
          </span>
        )}
      </div>
    );
  }

  return (
    <input
      ref={ref}
      className={baseClasses}
      aria-invalid={error || undefined}
      {...rest}
    />
  );
});
