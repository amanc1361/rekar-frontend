'use client';

import { useEffect } from 'react';
import { toEn } from '@/lib/utils';

type NumericMode = 'digits' | 'decimal';

function getNumericMode(input: HTMLInputElement): NumericMode | null {
  if (input.hasAttribute('data-money-input')) return null;
  const type = input.type.toLowerCase();
  const inputMode = input.inputMode.toLowerCase();

  if (type === 'number' || inputMode === 'decimal') return 'decimal';
  if (type === 'tel' || inputMode === 'numeric') return 'digits';

  return null;
}

function allowsNegative(input: HTMLInputElement) {
  if (input.min === '') return true;
  return Number(input.min) < 0;
}

function sanitizeNumericValue(value: string, mode: NumericMode, allowNegative: boolean) {
  const normalized = toEn(value);
  let out = '';
  let hasDecimal = false;
  let hasSign = false;

  for (const char of normalized) {
    if (/\d/.test(char)) {
      out += char;
      continue;
    }

    if (mode === 'decimal' && char === '.' && !hasDecimal) {
      out += char;
      hasDecimal = true;
      continue;
    }

    if (mode === 'decimal' && allowNegative && char === '-' && !hasSign && out.length === 0) {
      out += char;
      hasSign = true;
    }
  }

  return out;
}

function selectionRange(input: HTMLInputElement) {
  let start = input.value.length;
  let end = start;

  try {
    start = input.selectionStart ?? input.value.length;
    end = input.selectionEnd ?? start;
  } catch {
    // Some input types, notably number, do not expose text selection APIs.
  }

  return { start, end };
}

function candidateValue(input: HTMLInputElement, insertedText: string) {
  const { start, end } = selectionRange(input);
  return `${input.value.slice(0, start)}${insertedText}${input.value.slice(end)}`;
}

// setter اصلی مرورگر: React روی input.value نگهبان مقدار می‌گذارد؛ اگر مقدار با `input.value = …` عوض شود، React آن را
// تغییرِ خودش می‌داند و onChange را صدا نمی‌زند (state فیلد کنترل‌شده آن کلید را از دست می‌دهد — مثلاً فیلد تاریخ شمسی
// یا مبلغ با جداکننده که هر کلید در میان گم می‌شد). با setter پروتوتایپ، رویداد input به onChange فیلد می‌رسد.
const nativeValueSetter = typeof window === 'undefined'
  ? undefined
  : Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;

function setInputValue(input: HTMLInputElement, value: string) {
  const previous = input.value;
  if (previous === value) return;

  if (nativeValueSetter) nativeValueSetter.call(input, value);
  else input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function sanitizeInput(input: HTMLInputElement) {
  const mode = getNumericMode(input);
  if (!mode) return;

  setInputValue(input, sanitizeNumericValue(input.value, mode, allowsNegative(input)));
}

function insertSanitizedText(input: HTMLInputElement, rawText: string) {
  const mode = getNumericMode(input);
  if (!mode) return false;

  const allowNegative = allowsNegative(input);
  const { start, end } = selectionRange(input);
  const cleanText = sanitizeNumericValue(rawText, mode, allowNegative);
  const nextValue = sanitizeNumericValue(
    `${input.value.slice(0, start)}${cleanText}${input.value.slice(end)}`,
    mode,
    allowNegative
  );

  setInputValue(input, nextValue);
  const nextCaret = Math.min(start + cleanText.length, nextValue.length);
  try {
    input.setSelectionRange(nextCaret, nextCaret);
  } catch {
    // Number inputs cannot receive an explicit caret range.
  }
  return true;
}

export function NumericInputGuard() {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.target instanceof HTMLInputElement)) return;
      const mode = getNumericMode(event.target);
      if (!mode) return;

      if (['e', 'E', '+'].includes(event.key)) {
        event.preventDefault();
      }
    }

    function handleBeforeInput(event: InputEvent) {
      if (!(event.target instanceof HTMLInputElement)) return;
      const mode = getNumericMode(event.target);
      if (!mode || !event.data) return;

      const insertedText = sanitizeNumericValue(event.data, mode, allowsNegative(event.target));
      const nextValue = candidateValue(event.target, event.data);
      const sanitized = sanitizeNumericValue(nextValue, mode, allowsNegative(event.target));

      if (nextValue !== sanitized) {
        event.preventDefault();
        if (insertedText) {
          insertSanitizedText(event.target, event.data);
        }
      }
    }

    function handlePaste(event: ClipboardEvent) {
      if (!(event.target instanceof HTMLInputElement)) return;
      if (!getNumericMode(event.target)) return;

      const text = event.clipboardData?.getData('text') ?? '';
      event.preventDefault();
      insertSanitizedText(event.target, text);
    }

    function handleDrop(event: DragEvent) {
      if (!(event.target instanceof HTMLInputElement)) return;
      if (!getNumericMode(event.target)) return;

      const text = event.dataTransfer?.getData('text') ?? '';
      event.preventDefault();
      insertSanitizedText(event.target, text);
    }

    function handleInput(event: Event) {
      if (event.target instanceof HTMLInputElement) {
        sanitizeInput(event.target);
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('beforeinput', handleBeforeInput as EventListener, true);
    document.addEventListener('paste', handlePaste, true);
    document.addEventListener('drop', handleDrop, true);
    document.addEventListener('input', handleInput, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('beforeinput', handleBeforeInput as EventListener, true);
      document.removeEventListener('paste', handlePaste, true);
      document.removeEventListener('drop', handleDrop, true);
      document.removeEventListener('input', handleInput, true);
    };
  }, []);

  return null;
}
