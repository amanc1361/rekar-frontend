'use client';

import { cn } from '@/lib/utils';
import {
  forwardRef,
  useId,
  type TextareaHTMLAttributes,
} from 'react';
import { FormField } from './FormField';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, className, wrapperClassName, id, rows = 4, ...rest },
  ref
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const hasError = !!error;

  const control = (
    <textarea
      ref={ref}
      id={textareaId}
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn(
        'w-full rounded-md border bg-[var(--bg-primary)] px-3 py-2 text-sm leading-relaxed',
        'text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]',
        'transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        'focus:outline-none resize-y',
        hasError
          ? 'border-[var(--danger)] focus:ring-2 focus:ring-[var(--danger)]/20 focus:border-[var(--danger)]'
          : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] focus:border-[var(--color-brand-500)] focus:ring-2 focus:ring-[var(--color-brand-500)]/15',
        className
      )}
      {...rest}
    />
  );

  return (
    <FormField
      label={label}
      htmlFor={textareaId}
      error={error}
      hint={hint}
      required={rest.required}
      className={wrapperClassName}
    >
      {control}
    </FormField>
  );
});
