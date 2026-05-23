import { cn } from '@/lib/utils';
import type { LabelHTMLAttributes } from 'react';

type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  required?: boolean;
};

export function Label({ children, required, className, ...rest }: LabelProps) {
  return (
    <label
      className={cn(
        'block text-sm font-medium text-[var(--text-primary)] mb-1.5',
        className
      )}
      {...rest}
    >
      {children}
      {required && <span className="text-[var(--danger)] ms-0.5">*</span>}
    </label>
  );
}
