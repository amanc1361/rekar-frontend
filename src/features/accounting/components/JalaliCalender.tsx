'use client';

import { useEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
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

export function JalaliDateInput({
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
  const [isOpen, setIsOpen] = useState(false);
  const [textValue, setTextValue] = useState(selectedDate ? formatJalali(selectedDate) : '');
  const [viewDate, setViewDate] = useState<JalaliDate>(
    selectedDate ?? todayJalali ?? { year: 1403, month: 1, day: 1 }
  );
  const [yearText, setYearText] = useState(toPersianDigits(
    selectedDate?.year ?? todayJalali?.year ?? 1403
  ));
  const [localError, setLocalError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const singleDayCommitTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setTextValue(selectedDate ? formatJalali(selectedDate) : '');
    if (selectedDate) setViewDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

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
    setYearText(toPersianDigits(viewDate.year));
  }, [viewDate.year]);

  const minJalali = min ? isoToJalali(min) : null;
  const maxJalali = max ? isoToJalali(max) : null;

  function commitDate(date: JalaliDate) {
    if (singleDayCommitTimeoutRef.current) {
      window.clearTimeout(singleDayCommitTimeoutRef.current);
      singleDayCommitTimeoutRef.current = null;
    }

    const iso = jalaliToIso(date);
    if (!isIsoAllowed(iso, min, max)) {
      setLocalError('تاریخ خارج از بازه مجاز است');
      return;
    }

    setLocalError(null);
    setTextValue(formatJalali(date));
    setViewDate(date);
    onChange(iso);
    setIsOpen(false);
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

    const parsed = parseJalaliInput(textValue);
    if (!parsed) {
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

  function handleTextChange(nextValue: string) {
    const formatted = formatJalaliInput(nextValue);
    const digitCount = formatted.replace(/\D/g, '').length;
    setTextValue(formatted);
    setLocalError(null);

    if (singleDayCommitTimeoutRef.current) {
      window.clearTimeout(singleDayCommitTimeoutRef.current);
      singleDayCommitTimeoutRef.current = null;
    }

    const parsed = parseJalaliInput(formatted);
    if (!parsed) return;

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
    if (event.relatedTarget && rootRef.current?.contains(event.relatedTarget as Node)) {
      return;
    }

    window.setTimeout(() => {
      if (!rootRef.current?.contains(document.activeElement)) {
        commitText();
      }
    }, 0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      const committed = commitText({ closeOnSuccess: true });
      if (!committed) event.preventDefault();
    }
    if (event.key === 'Escape') setIsOpen(false);
    if (event.key === 'ArrowDown') setIsOpen(true);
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

  function commitYearText(nextText = yearText) {
    const normalized = toEnglishDigits(nextText).replace(/\D/g, '');
    const nextYear = Number(normalized);

    if (!Number.isInteger(nextYear) || normalized.length < 4) {
      setYearText(toPersianDigits(viewDate.year));
      return;
    }

    if ((minJalali && nextYear < minJalali.year) || (maxJalali && nextYear > maxJalali.year)) {
      setLocalError('تاریخ خارج از بازه مجاز است');
      setYearText(toPersianDigits(viewDate.year));
      return;
    }

    setLocalError(null);
    setViewDate({
      ...viewDate,
      year: nextYear,
      day: Math.min(viewDate.day, getJalaliMonthLength(nextYear, viewDate.month)),
    });
  }

  function handleYearTextChange(nextValue: string) {
    const normalized = toEnglishDigits(nextValue).replace(/\D/g, '').slice(0, 4);
    setYearText(toPersianDigits(normalized));
    setLocalError(null);

    if (normalized.length === 4) {
      commitYearText(normalized);
    }
  }

  return (
    <div ref={rootRef} onBlur={handleBlur} className={cn('relative', className)}>
      {name && <input type="hidden" name={name} value={value} />}
      <div className="relative">
        <CalendarDays
          size={16}
          className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"
        />
        <input
          id={id}
          value={textValue}
          onChange={(event) => handleTextChange(event.target.value)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          inputMode="numeric"
          autoComplete="off"
          dir="ltr"
          className={cn(
            'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 ps-10 text-sm tabular-nums',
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

      {isOpen && !disabled && (
        <div
          className="absolute z-30 mt-2 w-[min(21rem,calc(100vw-2rem))] rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-3 shadow-lg"
          dir="rtl"
        >
          <div className="mb-3 flex items-center gap-2">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setViewDate(addJalaliMonths(viewDate, -1))}className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
              aria-label="ماه قبل"
            >
              <ChevronRight size={16} />
            </button>

            <select
              value={viewDate.month}
              onChange={(event) => setViewDate({
                ...viewDate,
                month: Number(event.target.value),
                day: 1,
              })}
              className="h-8 min-w-28 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm"
            >
              {JALALI_MONTH_NAMES.map((monthName, index) => (
                <option key={monthName} value={index + 1}>{monthName}</option>
              ))}
            </select>

            <input
              value={yearText}
              onChange={(event) => handleYearTextChange(event.target.value)}
              onBlur={() => commitYearText()}
              onFocus={(event) => event.target.select()}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitYearText();
                }
              }}
              inputMode="numeric"
              dir="ltr"
              className="h-8 w-20 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-center text-sm tabular-nums"
              aria-label="سال"
            />

            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setViewDate(addJalaliMonths(viewDate, 1))}
              className="ms-auto flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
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
                  type="button"
                  disabled={isDisabled}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => commitDate(date)}
                  className={cn(
                    'flex h-9 items-center justify-center rounded-md text-sm tabular-nums transition-colors',
                    'hover:bg-[var(--interactive-hover)] disabled:pointer-events-none disabled:opacity-30',
                    isSelected && 'bg-[var(--text-primary)] text-[var(--bg-primary)] hover:bg-[var(--text-primary)]',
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
              className="h-8 rounded-md px-3 text-xs font-mediumtext-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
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
      )}
    </div>
  );
}
