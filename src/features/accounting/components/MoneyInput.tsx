'use client';

import { forwardRef } from 'react';
import { cn, toEn, toFa } from '@/lib/utils';

type Props = {
  value: string;          // raw decimal string
  onChange: (value: string) => void;
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
};

/**
 * MoneyInput — وقتی blur می‌شود فرمت می‌شود (1,000,000)
 * در حال تایپ، اعداد به انگلیسی تبدیل می‌شوند
 *
 * value همیشه به صورت decimal string بدون separator نگه داشته می‌شود
 * فقط نمایش (display) فرمت دارد
 */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput(
  { value, onChange, placeholder = '0', error, disabled, autoFocus, className },
  ref
) {
  const formatDisplay = (rawValue: string) => {
    if (!rawValue) return '';

    const [integerPart, decimalPart] = rawValue.split('.');
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    const formatted = decimalPart === undefined ? formattedInteger : `${formattedInteger}.${decimalPart}`;
    return toFa(formatted);
  };

  return (
    <input
      ref={ref}
      type="text"
      inputMode="decimal"
      dir="ltr"
      autoFocus={autoFocus}
      disabled={disabled}
      placeholder={placeholder}
      value={formatDisplay(value)}
      onFocus={(e) => {
        e.target.select();
      }}
      onChange={(e) => {
        // allow only digits and decimal point
        const cleaned = toEn(e.target.value).replace(/[^\d.]/g, '');
        onChange(cleaned);
      }}
      className={cn(
        'h-10 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm tabular-nums text-end',
        'transition-colors',
        'focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-offset-[var(--bg-primary)]',
        error
          ? 'border-[var(--danger)] focus:ring-[var(--danger)]'
          : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] focus:border-[var(--text-primary)] focus:ring-[var(--color-brand-500)]',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    />
  );
});
