'use client';

import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import {
  forwardRef,
  useId,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { FormField } from './FormField';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  wrapperClassName?: string;
  children?: ReactNode;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, placeholder, className, wrapperClassName, id, children, ...rest },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const hasError = !!error;

  const control = (
    <div className="relative">
      <select
        ref={ref}
        id={selectId}
        aria-invalid={hasError || undefined}
        className={cn(
          'h-10 w-full appearance-none rounded-md border bg-[var(--bg-primary)] ps-3 pe-10 text-sm',
          'text-[var(--text-primary)]',
          'transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50',
          'focus:outline-none',
          hasError
            ? 'border-[var(--danger)] focus:ring-2 focus:ring-[var(--danger)]/20 focus:border-[var(--danger)]'
            : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] focus:border-[var(--color-brand-500)] focus:ring-2 focus:ring-[var(--color-brand-500)]/15',
          className
        )}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
      />
    </div>
  );

  return (
    <FormField
      label={label}
      htmlFor={selectId}
      error={error}
      hint={hint}
      required={rest.required}
      className={wrapperClassName}
    >
      {control}
    </FormField>
  );
});
