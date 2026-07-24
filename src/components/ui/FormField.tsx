import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

type FormFieldProps = {
  label?: string;
  required?: boolean;
  htmlFor?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
};

export function FormField({
  label, required, htmlFor, error, hint, className, children,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          {label}
          {required && <span className="text-[var(--danger)] ms-0.5">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-[var(--danger)] mt-1" role="alert">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-tertiary)] mt-1">{hint}</p>
      ) : null}
    </div>
  );
}
