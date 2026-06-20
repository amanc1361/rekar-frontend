'use client';

import { cn } from '@/lib/utils';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
};

/**
 * Switch — یک on/off toggle visual با عرض جمع
 */
export function Switch({ checked, onChange, disabled, ariaLabel }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex items-center h-6 w-11 rounded-full transition-colors duration-200',
        'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-brand-500)]',
        disabled && 'opacity-50 cursor-not-allowed',
      )}
      style={{
        background: checked
          ? 'var(--color-brand-600)'
          : 'var(--bg-tertiary)',
        border: '1px solid ' + (checked ? 'var(--color-brand-600)' : 'var(--border-primary)'),
      }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200"
        style={{
          transform: checked ? 'translateX(-22px)' : 'translateX(-2px)',
        }}
      />
    </button>
  );
}
