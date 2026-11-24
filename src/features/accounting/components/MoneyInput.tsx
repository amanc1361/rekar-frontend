'use client';

import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from "react-dom";
import { amountToPersianWords, cn, toEn, toFa } from '@/lib/utils';

type Props = {
  value: string;          // raw decimal string
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
  currency?: string;
  required?: boolean;
  integer?: boolean;
  "aria-label"?: string;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
};

/** رقم و ممیز — جداکننده‌ها شمرده نمی‌شوند (برای جای مکان‌نما) */
const VALUE_CHAR = /[\d۰-۹٠-٩.]/;

/** مقدار خام: فقط رقم لاتین و ممیز */
function rawOf(s: string): string {
  return toEn(s).replace(/[^\d.]/g, '');
}

/** جداکننده‌ی هزارگان + ارقام فارسی — ۱۲۳۴۵۶۷ → ۱,۲۳۴,۵۶۷ */
function formatDisplay(rawValue: string): string {
  if (!rawValue) return '';
  const [integerPart, decimalPart] = rawValue.split('.');
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return toFa(decimalPart === undefined ? formattedInteger : `${formattedInteger}.${decimalPart}`);
}

function countValueChars(s: string): number {
  let n = 0;
  for (const ch of s) if (VALUE_CHAR.test(ch)) n++;
  return n;
}

/** جای مکان‌نما بعد از n اُمین رقم در رشته‌ی فرمت‌شده */
function caretAfterDigits(formatted: string, n: number): number {
  if (n <= 0) return 0;
  let seen = 0;
  let i = 0;
  while (i < formatted.length && seen < n) {
    if (VALUE_CHAR.test(formatted[i])) seen++;
    i++;
  }
  return i;
}

/**
 * MoneyInput — مبلغ را حین تایپ سه‌رقم‌سه‌رقم و با ارقام فارسی نشان می‌دهد
 * (۱,۲۳۴,۵۶۷) ولی مقدار خامِ بدون جداکننده را به والد می‌دهد.
 *
 * ── چرا input کنترل‌نشده است و رویدادش بومی؟ ───────────────────────────
 * وقتی رشته‌ی نمایشی (۱,۲۳۴) با چیزی که کاربر تایپ کرده (1234) فرق دارد،
 * input کنترل‌شده‌ی React مقدار DOM را قابل‌اعتماد به‌روز نمی‌کرد: یکی‌درمیان
 * کلید، نمایش به شکل خام و بی‌جداکننده برمی‌گشت (با تست مرورگر بازتولید شد).
 * پس مقدار DOM را خودمان در رویداد بومی input می‌نویسیم و React اصلاً prop
 * مقدار به این input نمی‌دهد؛ همگام‌سازی با تغییرِ بیرونیِ value هم در افکت
 * انجام می‌شود. جای مکان‌نما در میکروتسک بعدی ست می‌شود، چون مرورگر بعد از
 * هندلر مکان‌نما را سرِ جای محاسبه‌ی خودش می‌برد.
 */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput(
  { value, onChange, placeholder = '0', error, disabled, autoFocus, className, id, currency, required, integer, "aria-label": label },
  ref
) {
  const innerRef = useRef<HTMLInputElement | null>(null);
  const tooltipId = useId();
  const [focused, setFocused] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const words = value ? amountToPersianWords(value, currency) : '';
  useEffect(() => {
    if (!focused) return;
    function place() {
      const rect = innerRef.current?.getBoundingClientRect();
      if (rect) setPosition({ top: rect.bottom + 4, left: Math.max(8, Math.min(rect.left, window.innerWidth - 288)) });
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [focused]);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;

    const handleInput = () => {
      const raw = rawOf(el.value.replace(/٫/g, '.'));
      const [whole, ...fraction] = raw.split('.');
      const cleaned = integer ? raw.replace(/\./g, '') : fraction.length ? whole + '.' + fraction.join('') : whole;
      const formatted = formatDisplay(cleaned);
      const digitsBeforeCaret = countValueChars(el.value.slice(0, el.selectionStart ?? el.value.length));
      const caret = caretAfterDigits(formatted, digitsBeforeCaret);

      el.value = formatted;
      queueMicrotask(() => {
        try {
          if (document.activeElement === el) el.setSelectionRange(caret, caret);
        } catch {
          /* ورودی‌هایی که selection ندارند */
        }
      });

      onChangeRef.current(cleaned);
    };

    el.addEventListener('input', handleInput);
    return () => el.removeEventListener('input', handleInput);
  }, [integer]);

  // مقدار اولیه و هر تغییر بیرونی (ذخیره، انصراف، بارگذاری دوباره)
  useEffect(() => {
    const el = innerRef.current;
    if (el && rawOf(el.value) !== value) el.value = formatDisplay(value);
  }, [value]);

  return (<>
    <input
      ref={(node) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      id={id}
      aria-label={label}
      required={required}
      data-money-input
      title={focused ? undefined : words || undefined}
      aria-describedby={focused && words ? tooltipId : undefined}
      onBlur={() => setFocused(false)}
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      dir="ltr"
      autoFocus={autoFocus}
      disabled={disabled}
      placeholder={placeholder}
      defaultValue={formatDisplay(value)}
      onFocus={(e) => {
        setFocused(true);
        e.target.select();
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
    {focused && words && createPortal(
      <span id={tooltipId} dir="rtl" role="tooltip" style={position}
        className="pointer-events-none fixed z-[9999] max-w-72 rounded bg-[var(--text-primary)] px-2 py-1 text-xs text-[var(--bg-primary)] shadow">
        {words}
      </span>, document.body)}
  </>);
});
