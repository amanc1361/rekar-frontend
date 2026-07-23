import { cn } from '@/lib/utils';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
};

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-brand-600)] text-[var(--text-on-brand)] hover:bg-[var(--color-brand-700)] active:bg-[var(--color-brand-800)] disabled:opacity-50 shadow-sm',
  secondary:
    'bg-[var(--bg-tertiary)] text-[var(--text-primary)] hover:bg-[var(--interactive-hover)] active:bg-[var(--interactive-active)] disabled:opacity-50 border border-[var(--border-primary)]',
  ghost:
    'bg-transparent text-[var(--text-primary)] hover:bg-[var(--interactive-hover)] active:bg-[var(--interactive-active)] disabled:opacity-50',
  danger:
    'bg-[var(--danger)] text-white hover:opacity-90 active:opacity-80 disabled:opacity-50 shadow-sm',
  outline:
    'bg-transparent text-[var(--text-primary)] border border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)] hover:border-[var(--border-strong)] disabled:opacity-50',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-10 px-4 text-sm gap-2',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    fullWidth = false,
    iconStart,
    iconEnd,
    disabled,
    className,
    children,
    ...rest
  },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium rounded-md transition-all duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-500)]',
        'select-none whitespace-nowrap',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        loading && 'cursor-wait',
        className
      )}
      {...rest}
    >
      {loading ? <Spinner size={size === 'sm' ? 12 : size === 'lg' ? 18 : 16} /> : iconStart}
      {children}
      {!loading && iconEnd}
    </button>
  );
});
