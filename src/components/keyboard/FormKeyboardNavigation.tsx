'use client';

import { useEffect } from 'react';

const FOCUSABLE_SELECTOR = [
  'input:not([type="hidden"]):not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function isEditableControl(target: EventTarget | null): target is HTMLElement {
  if (!(target instanceof HTMLElement)) return false;
  return target.matches('input, select, textarea');
}

function getFocusableControls(container: ParentNode): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter((element) => {
      if (element.tabIndex < 0) return false;
      if (element.hasAttribute('aria-hidden')) return false;
      return element.offsetParent !== null || element === document.activeElement;
    });
}

function focusNextControl(current: HTMLElement) {
  const container = current.closest('form') ?? document;
  const controls = getFocusableControls(container);
  const index = controls.indexOf(current);
  // فقط فیلدهای قابل‌ویرایش به‌عنوان «فیلد بعدی» در نظر گرفته می‌شوند؛
  // دکمه‌ها (مثل submit) نباید صرفاً فوکوس شوند، بلکه باید فرم را ارسال کنند.
  const next = controls.slice(index + 1).find(isEditableControl);

  if (next) {
    next.focus();
    if (next instanceof HTMLInputElement) next.select();
    return;
  }

  if (container instanceof HTMLFormElement) {
    const submitter = controls.find((element) => {
      if (!(element instanceof HTMLButtonElement || element instanceof HTMLInputElement)) return false;
      return element.type === 'submit';
    });
    if (submitter) {
      submitter.click();
    } else {
      container.requestSubmit();
    }
  }
}

function selectNextOption(select: HTMLSelectElement) {
  const enabledOptions = Array.from(select.options).filter((option) => !option.disabled);
  if (enabledOptions.length === 0) return;

  const currentIndex = enabledOptions.findIndex((option) => option.value === select.value);
  const nextOption = enabledOptions[Math.min(currentIndex + 1, enabledOptions.length - 1)];
  if (!nextOption || nextOption.value === select.value) return;

  select.value = nextOption.value;
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

export function FormKeyboardNavigation() {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (!isEditableControl(event.target)) return;

      if (event.key === 'ArrowDown' && event.target instanceof HTMLSelectElement && !event.target.multiple) {
        event.preventDefault();
        selectNextOption(event.target);
        return;
      }

      if (event.key !== 'Enter') return;
      if (event.target instanceof HTMLTextAreaElement) return;
      if (event.target instanceof HTMLInputElement) {
        const inputType = event.target.type;
        if (['button', 'submit', 'reset', 'checkbox', 'radio', 'file'].includes(inputType)) return;
      }

      event.preventDefault();
      focusNextControl(event.target);
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return null;
}
