'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useCalendarFormat } from '@/features/tenant/CalendarPreference';
import { cn } from '@/lib/utils';
import {
  addJalaliMonths,
  formatJalali,
  formatJalaliInput,
  getJalaliMonthLength,
  getMonthGrid,
  isoToJalali,
  jalaliToIso,
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS,
  parseJalaliInput,
  toEnglishDigits,
  toPersianDigits,
  todayIsoDate,
  type JalaliDate,
} from '@/lib/utils/jalali';

type JalaliDateInputProps = {
  'aria-label'?: string;
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  placeholder?: string;
  className?: string;
};

function sameDate(a: JalaliDate | null, b: JalaliDate | null): boolean {
  return !!a && !!b && a.year === b.year && a.month === b.month && a.day === b.day;
}

function isIsoAllowed(iso: string, min?: string, max?: string): boolean {
  if (min && iso < min) return false;
  if (max && iso > max) return false;
  return true;
}

function countDigits(value: string): number {
  return toEnglishDigits(value).replace(/\D/g, '').length;
}

function caretPositionAfterDigit(value: string, digitCount: number): number {
  if (digitCount <= 0) return 0;

  let seen = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (/\d/.test(toEnglishDigits(value[index]))) {
      seen += 1;
      if (seen === digitCount) {
        let nextIndex = index + 1;
        while (nextIndex < value.length && !/\d/.test(toEnglishDigits(value[nextIndex]))) {
          nextIndex += 1;
        }
        return nextIndex;
      }
    }
  }

  return value.length;
}

function formatSeparatedJalaliInput(value: string): string {
  const normalized = toEnglishDigits(value)
    .replace(/[.\-\s]+/g, '/')
    .replace(/[^\d/]/g, '');

  if (!normalized.includes('/')) return formatJalaliInput(value);

  const parts = normalized.split('/').slice(0, 3);
  const year = (parts[0] ?? '').replace(/\D/g, '').slice(0, 4);
  const monthAndMaybeDay = (parts[1] ?? '').replace(/\D/g, '');
  const month = monthAndMaybeDay.slice(0, 2);
  const overflowDay = monthAndMaybeDay.slice(2, 4);
  const explicitDay = (parts[2] ?? '').replace(/\D/g, '').slice(0, 2);
  const day = explicitDay || overflowDay;
  const formattedParts = [year];

  if (parts.length > 1) formattedParts.push(month);
  if (parts.length > 2 || overflowDay) formattedParts.push(day);

  return toPersianDigits(formattedParts.join('/'));
}

function parseFlexibleJalaliInput(value: string): JalaliDate | null {
  return parseJalaliInput(value) ?? parseJalaliInput(formatJalaliInput(value));
}

function addJalaliDays(date: JalaliDate, amount: number): JalaliDate {
  const iso = jalaliToIso(date);
  const gregorian = new Date(`${iso}T00:00:00`);
  gregorian.setDate(gregorian.getDate() + amount);
  const nextIso = [
    gregorian.getFullYear(),
    String(gregorian.getMonth() + 1).padStart(2, '0'),
    String(gregorian.getDate()).padStart(2, '0'),
  ].join('-');

  return isoToJalali(nextIso) ?? date;
}

export function JalaliDateInput(props: JalaliDateInputProps) {
  const format = useCalendarFormat();
  if (format === 'jalali') return <PersianDateInput {...props} />;

  const { onChange, value, error, className, ...attributes } = props;
  return (
    <div className={cn('relative', className)}>
      <input {...attributes} type="date" dir="ltr" value={value.slice(0, 10)}
        aria-invalid={error || undefined} onChange={(event) => onChange(event.target.value)}
        className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm',
          error ? 'border-[var(--danger)]' : 'border-[var(--border-primary)]')} />
    </div>
  );
}

function PersianDateInput({
  'aria-label': ariaLabel,
  id,
  name,
  value,
  onChange,
  min,
  max,
  required,
  disabled,
  error,
  placeholder = '۱۴۰۳/۰۱/۱۵',
  className,
}: JalaliDateInputProps) {
  const selectedDate = useMemo(() => isoToJalali(value), [value]);
  const todayIso = todayIsoDate();
  const todayJalali = useMemo(() => isoToJalali(todayIso), [todayIso]);
  // بازه‌ی سال‌ها برای انتخاب سریع از منوی کشویی (حول سال جاری)
  const yearOptions = useMemo(() => {
    const base = todayJalali?.year ?? 1403;
    const years: number[] = [];
    for (let y = base + 5; y >= base - 20; y -= 1) years.push(y);
    return years;
  }, [todayJalali]);
  const [isOpen, setIsOpen] = useState(false);
  const [textValue, setTextValue] = useState(selectedDate ? formatJalali(selectedDate) : '');
  const [viewDate, setViewDate] = useState<JalaliDate>(
    selectedDate ?? todayJalali ?? { year: 1403, month: 1, day: 1 }
  );
  const [yearText, setYearText] = useState(toPersianDigits(
    selectedDate?.year ?? todayJalali?.year ?? 1403
  ));
  const [isEditingYear, setIsEditingYear] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dayButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const singleDayCommitTimeoutRef = useRef<number | null>(null);
  const shouldFocusCalendarDateRef = useRef(false);
  const [popoverPosition, setPopoverPosition] = useState({ top: 0, left: 0, width: 336 });

  useEffect(() => {
    if (isOpen) return;

    setTextValue(selectedDate ? formatJalali(selectedDate) : '');
    if (selectedDate) setViewDate(selectedDate);
  }, [selectedDate, isOpen]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setIsOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;

    function updatePopoverPosition() {
      const root = rootRef.current;
      if (!root) return;

      const rect = root.getBoundingClientRect();
      const width = Math.min(336, Math.max(240, window.innerWidth - 32));
      const estimatedHeight = 360;
      const belowTop = rect.bottom + 8;
      const top = belowTop + estimatedHeight > window.innerHeight - 16
        ? Math.max(16, rect.top - estimatedHeight - 8)
        : belowTop;
      const alignedLeft = rect.right - width;
      const left = Math.min(Math.max(16, alignedLeft), window.innerWidth - width - 16);

      setPopoverPosition({ top, left, width });
    }

    updatePopoverPosition();
    window.addEventListener('resize', updatePopoverPosition);
    window.addEventListener('scroll', updatePopoverPosition, true);

    return () => {
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', updatePopoverPosition, true);
    };
  }, [isOpen]);

  useEffect(() => () => {
    if (singleDayCommitTimeoutRef.current) {
      window.clearTimeout(singleDayCommitTimeoutRef.current);
    }
  }, []);

  const monthCells = useMemo(
    () => getMonthGrid(viewDate.year, viewDate.month),
    [viewDate.year, viewDate.month]
  );

  useEffect(() => {
    if (!isEditingYear) setYearText(toPersianDigits(viewDate.year));
  }, [isEditingYear, viewDate.year]);

  useEffect(() => {
    if (!isOpen || !shouldFocusCalendarDateRef.current) return;

    dayButtonRefs.current.get(jalaliToIso(viewDate))?.focus();
    shouldFocusCalendarDateRef.current = false;
  }, [isOpen, viewDate]);

  function commitDate(date: JalaliDate) {
    if (singleDayCommitTimeoutRef.current) {
      window.clearTimeout(singleDayCommitTimeoutRef.current);
      singleDayCommitTimeoutRef.current = null;
    }

    applyDate(date, { close: true });
  }

  function applyDate(date: JalaliDate, { close = false }: { close?: boolean } = {}) {
    const iso = jalaliToIso(date);
    if (!isIsoAllowed(iso, min, max)) {
      setLocalError('تاریخ خارج از بازه مجاز است');
      return;
    }

    setLocalError(null);
    setTextValue(formatJalali(date));
    setViewDate(date);
    onChange(iso);
    if (close) setIsOpen(false);
  }

  function commitText({ closeOnSuccess = false }: { closeOnSuccess?: boolean } = {}): boolean {
    if (singleDayCommitTimeoutRef.current) {
      window.clearTimeout(singleDayCommitTimeoutRef.current);
      singleDayCommitTimeoutRef.current = null;
    }

    if (!textValue.trim()) {
      setLocalError(required ? 'تاریخ را وارد کنید' : null);
      if (!required) onChange('');
      return !required;
    }

    const parsed = parseFlexibleJalaliInput(textValue);
    if (!parsed) {
      const yearOnly = toEnglishDigits(textValue).replace(/\D/g, '');
      const yearNumber = Number(yearOnly);
      if (yearOnly.length === 4 && yearNumber >= 1200 && yearNumber <= 1600) {
        setLocalError(null);
        setViewDate((current) => ({
          ...current,
          year: yearNumber,
          day: Math.min(current.day, getJalaliMonthLength(yearNumber, current.month)),
        }));
        return false;
      }

      setLocalError('تاریخ شمسی معتبر نیست');
      return false;
    }

    const iso = jalaliToIso(parsed);
    if (!isIsoAllowed(iso, min, max)) {
      setLocalError('تاریخ خارج از بازه مجاز است');
      return false;
    }

    setLocalError(null);
    setTextValue(formatJalali(parsed));
    setViewDate(parsed);
    onChange(iso);
    if (closeOnSuccess) setIsOpen(false);
    return true;
  }

  function handleTextChange(input: HTMLInputElement) {
    const nextValue = input.value;
    const digitPosition = countDigits(nextValue.slice(0, input.selectionStart ?? nextValue.length));
    const formatted = formatSeparatedJalaliInput(nextValue);
    const digitCount = countDigits(formatted);
    const nextCaret = caretPositionAfterDigit(formatted, digitPosition);

    setTextValue(formatted);
    setLocalError(null);
    window.requestAnimationFrame(() => {
      inputRef.current?.setSelectionRange(nextCaret, nextCaret);
    });

    if (singleDayCommitTimeoutRef.current) {
      window.clearTimeout(singleDayCommitTimeoutRef.current);
      singleDayCommitTimeoutRef.current = null;
    }

    const parsed = parseFlexibleJalaliInput(formatted);
    if (!parsed) {
      const yearOnly = toEnglishDigits(formatted).replace(/\D/g, '');
      const yearNumber = Number(yearOnly);
      if (yearOnly.length === 4 && yearNumber >= 1200 && yearNumber <= 1600) {
        setViewDate((current) => ({
          ...current,
          year: yearNumber,
          day: Math.min(current.day, getJalaliMonthLength(yearNumber, current.month)),
        }));
      }
      return;
    }

    const iso = jalaliToIso(parsed);
    if (!isIsoAllowed(iso, min, max)) return;

    if (digitCount === 8) {
      setViewDate(parsed);
      onChange(iso);
      return;
    }

    if (digitCount === 7) {
      singleDayCommitTimeoutRef.current = window.setTimeout(() => {
        setViewDate(parsed);
        onChange(iso);
        singleDayCommitTimeoutRef.current = null;
      }, 500);
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const nextFocus = event.relatedTarget as Node | null;
    if (
      nextFocus &&
      (rootRef.current?.contains(nextFocus) || popoverRef.current?.contains(nextFocus))
    ) {
      return;
    }

    window.setTimeout(() => {
      const activeElement = document.activeElement;
      if (
        !rootRef.current?.contains(activeElement) &&
        !popoverRef.current?.contains(activeElement)
      ) {
        commitText();
      }
    }, 0);
  }

  function focusNextFormField() {
    const inputEl = inputRef.current;
    if (!inputEl) return;
    const form = inputEl.form;
    // مجموعه‌ی فیلدهای قابل فوکوس فرم را بگیر و به فیلد بعدی برو
    const focusable = Array.from(
      (form ?? document).querySelectorAll<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not(button)'
      )
    ).filter((el) => el.tabIndex >= 0 && (el.offsetParent !== null || el === inputEl));
    const idx = focusable.indexOf(inputEl);
    if (idx >= 0 && idx + 1 < focusable.length) {
      focusable[idx + 1].focus();
      if (focusable[idx + 1] instanceof HTMLInputElement) {
        (focusable[idx + 1] as HTMLInputElement).select?.();
      }
    } else {
      inputEl.blur();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      // همیشه جلوی submit/رفتار پیش‌فرض را بگیر تا Enter فقط تاریخ را ثبت کند
      event.preventDefault();
      const committed = commitText({ closeOnSuccess: true });
      if (committed) {
        // ثبت موفق → به کنترل بعدی فرم برو
        window.requestAnimationFrame(() => focusNextFormField());
      }
    }
    if (event.key === 'Escape') setIsOpen(false);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      shouldFocusCalendarDateRef.current = true;
      if (selectedDate) setViewDate(selectedDate);
    }
  }

  function moveCalendarFocus(nextDate: JalaliDate) {
    const iso = jalaliToIso(nextDate);
    if (!isIsoAllowed(iso, min, max)) return;

    shouldFocusCalendarDateRef.current = true;
    setViewDate(nextDate);
  }

  function handleCalendarDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: JalaliDate) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      commitDate(date);
      return;
    }

    const navigationKeys = [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'PageUp',
      'PageDown',
      'Escape',
    ];

    if (!navigationKeys.includes(event.key)) return;
    event.preventDefault();

    if (event.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.focus();
      return;
    }

    if (event.key === 'ArrowLeft') moveCalendarFocus(addJalaliDays(date, 1));
    if (event.key === 'ArrowRight') moveCalendarFocus(addJalaliDays(date, -1));
    if (event.key === 'ArrowUp') moveCalendarFocus(addJalaliDays(date, -7));
    if (event.key === 'ArrowDown') moveCalendarFocus(addJalaliDays(date, 7));
    if (event.key === 'Home') moveCalendarFocus({ ...date, day: 1 });
    if (event.key === 'End') moveCalendarFocus({
      ...date,
      day: getJalaliMonthLength(date.year, date.month),
    });
    if (event.key === 'PageUp') moveCalendarFocus(addJalaliMonths(date, event.shiftKey ? -12 : -1));
    if (event.key === 'PageDown') moveCalendarFocus(addJalaliMonths(date, event.shiftKey ? 12 : 1));
  }

  function setToday() {
    const today = isoToJalali(todayIso);
    if (today) commitDate(today);
  }

  function setMonthEdge(day: number) {
    commitDate({
      year: viewDate.year,
      month: viewDate.month,
      day: Math.min(day, getJalaliMonthLength(viewDate.year, viewDate.month)),
    });
  }

  function commitMonth(nextMonth: number) {
    const nextViewDate = {
      ...viewDate,
      month: nextMonth,
      day: Math.min(viewDate.day, getJalaliMonthLength(viewDate.year, nextMonth)),
    };

    setLocalError(null);
    setViewDate(nextViewDate);
  }

  // تغییر مستقیم سال (برای select و دکمه‌های سال قبل/بعد)
  function commitYear(nextYear: number) {
    if (!Number.isInteger(nextYear) || nextYear < 1200 || nextYear > 1600) return;
    setLocalError(null);
    setYearText(toPersianDigits(nextYear));
    setIsEditingYear(false);
    setViewDate((current) => ({
      ...current,
      year: nextYear,
      day: Math.min(current.day, getJalaliMonthLength(nextYear, current.month)),
    }));
  }

  return (
    <div ref={rootRef} onBlur={handleBlur} className={cn('relative', className)}>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      <div className="relative min-w-[7.5rem]">
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (disabled) return;
            setIsOpen((open) => !open);
            inputRef.current?.focus();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-secondary)] disabled:pointer-events-none"
          aria-label="باز کردن تقویم"
        >
          <CalendarDays size={16} />
        </button>
        <input
          ref={inputRef}
          id={id}
          aria-label={ariaLabel}
          value={textValue}
          onChange={(event) => handleTextChange(event.target)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          inputMode="numeric"
          autoComplete="off"
          dir="ltr"
          className={cn(
            'h-11 w-full rounded-md border bg-[var(--bg-primary)] pl-3 pr-10 text-sm tabular-nums',
            'text-left text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]',
            'transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            'focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-offset-[var(--bg-primary)]',
            error || localError
              ? 'border-[var(--danger)] focus:ring-[var(--danger)]'
              : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] focus:border-[var(--text-primary)] focus:ring-[var(--color-brand-500)]'
          )}
        />
      </div>

      {localError && (
        <p className="mt-1 text-xs text-[var(--danger)]">{localError}</p>
      )}

      {isOpen && !disabled && typeof document !== 'undefined' && createPortal((
        <div
          ref={popoverRef}
          className="fixed z-[1000] rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-3 shadow-lg"
          style={{
            top: popoverPosition.top,
            left: popoverPosition.left,
            width: popoverPosition.width,
          }}
          dir="rtl"
        >
          <div className="mb-3 flex items-center gap-1.5">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setViewDate(addJalaliMonths(viewDate, -1))}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
              aria-label="ماه قبل"
            >
              <ChevronRight size={16} />
            </button>

            <select
              value={viewDate.month}
              onChange={(event) => commitMonth(Number(event.target.value))}
              className="h-8 flex-1 min-w-0 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1.5 text-sm cursor-pointer"
              aria-label="ماه"
            >
              {JALALI_MONTH_NAMES.map((monthName, index) => (
                <option key={monthName} value={index + 1}>{monthName}</option>
              ))}
            </select>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commitYear(viewDate.year - 1)}
                className="flex h-8 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
                aria-label="سال قبل"
              >
                <ChevronRight size={14} />
              </button>
              <select
                value={viewDate.year}
                onChange={(event) => commitYear(Number(event.target.value))}
                className="h-8 w-[4.5rem] rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1 text-center text-sm tabular-nums cursor-pointer"
                aria-label="سال"
              >
                {/* اگر سال انتخاب‌شده خارج از بازه بود، آن را هم اضافه کن */}
                {!yearOptions.includes(viewDate.year) && (
                  <option value={viewDate.year}>{toPersianDigits(viewDate.year)}</option>
                )}
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{toPersianDigits(y)}</option>
                ))}
              </select>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commitYear(viewDate.year + 1)}
                className="flex h-8 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
                aria-label="سال بعد"
              >
                <ChevronLeft size={14} />
              </button>
            </div>

            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setViewDate(addJalaliMonths(viewDate, 1))}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
              aria-label="ماه بعد"
            >
              <ChevronLeft size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-[var(--text-tertiary)]">
            {JALALI_WEEKDAYS.map((dayName) => (
              <div key={dayName} className="py-1">{dayName}</div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {monthCells.map((date, index) => {
              if (!date) return <div key={`empty-${index}`} className="h-9" />;

              const iso = jalaliToIso(date);
              const isSelected = sameDate(date, selectedDate);
              const isToday = sameDate(date, todayJalali);
              const isDisabled = !isIsoAllowed(iso, min, max);

              return (
                <button
                  key={iso}
                  ref={(node) => {
                    if (node) dayButtonRefs.current.set(iso, node);
                    else dayButtonRefs.current.delete(iso);
                  }}
                  type="button"
                  disabled={isDisabled}
                  tabIndex={sameDate(date, viewDate) ? 0 : -1}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => commitDate(date)}
                  onKeyDown={(event) => handleCalendarDayKeyDown(event, date)}
                  className={cn(
                    'flex h-9 items-center justify-center rounded-md text-sm tabular-nums transition-colors',
                    'hover:bg-[var(--interactive-hover)] disabled:pointer-events-none disabled:opacity-30',
                    isSelected &&
                      'border-2 border-[var(--color-brand-500)] bg-[color-mix(in_srgb,var(--color-brand-500)_12%,transparent)] font-semibold text-[var(--color-brand-700)] hover:bg-[color-mix(in_srgb,var(--color-brand-500)_16%,transparent)]',
                    !isSelected && isToday && 'border border-[var(--border-strong)] text-[var(--text-primary)]'
                  )}
                >
                  {toPersianDigits(date.day)}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-primary)] pt-3">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={setToday}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--bg-tertiary)] px-3 text-xs font-medium hover:bg-[var(--interactive-hover)]"
            >
              <RotateCcw size={13} />
              امروز
            </button>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setMonthEdge(1)}
              className="h-8 rounded-md px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
            >
              اول ماه
            </button>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setMonthEdge(31)}
              className="h-8 rounded-md px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
            >
              پایان ماه
            </button>
          </div>
        </div>
      ), document.body)}
    </div>
  );
}
