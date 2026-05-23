'use client';

import { Input } from '@/components/ui';
import { Phone } from 'lucide-react';
import { forwardRef, type InputHTMLAttributes } from 'react';
import { toEn } from '@/lib/utils';

type PhoneInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  error?: boolean;
};

/**
 * PhoneInput — wrapper شده‌ی Input مخصوص شماره موبایل ایرانی
 *
 * - inputMode=numeric → کیبورد عددی روی موبایل
 * - autoComplete=tel
 * - maxLength=11
 * - placeholder در حالت LTR (چون عددی است)
 * - autoTransform: اعداد فارسی → لاتین در onChange
 */
export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(function PhoneInput(
  { error, onChange, ...rest },
  ref
) {
  return (
    <Input
      ref={ref}
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      placeholder="09123456789"
      dir="ltr"
      maxLength={11}
      iconStart={<Phone size={16} />}
      error={error}
      onChange={(e) => {
        // اعداد فارسی را به لاتین تبدیل می‌کنیم تا backend مشکلی نداشته باشد
        const cleaned = toEn(e.target.value).replace(/[^\d]/g, '');
        e.target.value = cleaned;
        onChange?.(e);
      }}
      {...rest}
    />
  );
});
