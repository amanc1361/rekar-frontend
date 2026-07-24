'use client';

import { cn } from '@/lib/utils';
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';

type OTPInputProps = {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
  error?: boolean;
};

export function OTPInput({
  length = 6,
  value,
  onChange,
  onComplete,
  autoFocus = true,
  disabled = false,
  error = false,
}: OTPInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // مقدار را به آرایه‌ای از کاراکترها تبدیل می‌کنیم
  const digits = value.padEnd(length, ' ').slice(0, length).split('');

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  // وقتی value کامل شد، onComplete را صدا بزن
  useEffect(() => {
    if (value.length === length && onComplete) {
      onComplete(value);
    }
  }, [value, length, onComplete]);

  const handleChange = (index: number, char: string) => {
    // فقط رقم
    const digit = char.replace(/\D/g, '').slice(-1);
    if (!digit) return;

    const newDigits = [...digits];
    newDigits[index] = digit;
    const newValue = newDigits.join('').replace(/ /g, '').slice(0, length);
    onChange(newValue);

    // برو به خانه بعدی
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const newDigits = [...digits];

      if (digits[index] && digits[index] !== ' ') {
        // اگر این خانه پر است، فقط همین را پاک کن
        newDigits[index] = ' ';
      } else if (index > 0) {
        // اگر خالی است، یکی برگرد و آنجا را پاک کن
        newDigits[index - 1] = ' ';
        inputRefs.current[index - 1]?.focus();
      }

      onChange(newDigits.join('').replace(/ /g, ''));
    } else if (e.key === 'ArrowLeft' && index > 0) {
      // در RTL، Arrow Left یعنی به جلو
      // اما برای OTP می‌خواهیم ترتیب طبیعی LTR باشد چون اعداد اند
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (pasted) {
      onChange(pasted);
      // فوکوس روی آخرین خانه پر
      const lastIndex = Math.min(pasted.length, length - 1);
      inputRefs.current[lastIndex]?.focus();
    }
  };

  return (
    <div
      className="flex gap-2 ltr-content justify-center"
      dir="ltr"
      role="group"
      aria-label="کد تایید شش رقمی"
    >
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { inputRefs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digits[i] === ' ' ? '' : digits[i]}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          disabled={disabled}
          aria-invalid={error || undefined}
          className={cn(
            'w-11 h-13 sm:w-12 sm:h-14 rounded-md border bg-[var(--bg-primary)]',
            'text-center text-xl font-semibold tabular-nums',
            'text-[var(--text-primary)]',
            'transition-all',
            'focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-offset-[var(--bg-primary)]',
            error
              ? 'border-[var(--danger)] focus:ring-[var(--danger)]'
              : 'border-[var(--border-secondary)] focus:border-[var(--text-primary)] focus:ring-[var(--color-brand-500)]',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
          aria-label={`رقم ${i + 1}`}
        />
      ))}
    </div>
  );
}
