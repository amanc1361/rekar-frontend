'use client';

import { focusNextFormInput } from './focusNextFormInput';
import { useCallback, type KeyboardEvent } from 'react';

/**
 * useGridKeyboardNav — ناوبری کیبورد «صفحه‌کلیدمحور» برای جدول‌های ردیفی
 * (ردیف‌های فاکتور فروش/خرید، اسناد انبار، سند حسابداری).
 *
 * رفتار (مشابه سپیدار/راهکاران):
 *  • Enter        → سلول بعدی؛ در آخرین ستون → اولین سلول ردیف بعد.
 *                   اگر ردیف بعدی وجود نداشت و onAddRow داده شده باشد → ردیف جدید ساخته و
 *                   فوکوس به آن می‌رود. Enter هرگز فرم را submit نمی‌کند.
 *  • Arrow ↑/↓    → همان ستون در ردیف بالا/پایین.
 *  • Arrow ←/→    → ستون مجاور (RTL-aware: ← یعنی ستون بعدی).
 *  • Ctrl+Enter   → submit فرم (تنها راه کیبوردی ثبت).
 *  • Ctrl+Delete  → حذف ردیف فعلی (اگر onDeleteRow داده شده باشد).
 *
 * نحوه‌ی استفاده:
 *   const onKeyDown = useGridKeyboardNav({ colCount: 5, onAddRow, onDeleteRow, onSubmit });
 *   <form onKeyDown={onKeyDown}> … <td data-grid-row={i} data-grid-col={c}>…</td>
 *
 * سلول‌ها با data-grid-row / data-grid-col علامت‌گذاری می‌شوند. اولین کنترل
 * قابل‌فوکوس داخل هر سلول هدف است. Textarea و دکمه‌ها استثنا هستند تا رفتار
 * طبیعی‌شان حفظ شود.
 */

const FOCUSABLE =
  'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"]), [role="combobox"]:not([aria-disabled="true"])';

function visibleFocusable(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.offsetParent !== null && el.tabIndex >= 0,
  );
}

export type GridKeyboardNavOptions = {
  /** تعداد ستون‌های قابل‌ناوبری (ایندکس آخر = colCount-1) */
  colCount: number;
  /** ساخت ردیف جدید؛ باید تعداد ردیف‌های جدید را برگرداند یا هیچ (بعد از رندر فوکوس می‌رود) */
  onAddRow?: () => void;
  /** حذف ردیف با ایندکس داده‌شده (Ctrl+Delete) */
  onDeleteRow?: (rowIndex: number) => void;
  /** submit فرم با Ctrl+Enter */
  onSubmit?: () => void;
  /** selector ناحیه‌ی اسکرول جدول (برای نگه‌داشتن ردیف فعال در دید) */
  scrollAreaSelector?: string;
  /** اگر true، Enter در آخرین ستون به‌جای ردیف بعد، همان ردیف را می‌بندد (برای فرم‌های تک‌ردیفی) */
  stayOnLastCol?: boolean;
};

export function useGridKeyboardNav(opts: GridKeyboardNavOptions) {
  const { colCount, onAddRow, onDeleteRow, onSubmit, scrollAreaSelector, stayOnLastCol } = opts;

  return useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.defaultPrevented || event.nativeEvent.isComposing) return;
      const target = event.target as HTMLElement;
      const root = event.currentTarget;

      // Ctrl+Enter → submit (تنها مسیر کیبوردی ثبت)
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        onSubmit?.();
        return;
      }

      if (event.shiftKey || event.altKey) return;
      if (target.tagName === 'TEXTAREA') return;

      const currentCell = target.closest<HTMLElement>('[data-grid-row][data-grid-col]');

      const focusInCell = (rowIndex: number, colIndex: number): boolean => {
        const cell = root.querySelector<HTMLElement>(
          `[data-grid-row="${rowIndex}"][data-grid-col="${colIndex}"]`,
        );
        if (!cell) return false;
        const next = visibleFocusable(cell).at(0);
        if (!next) return false;

        // نگه‌داشتن ردیف در دید ناحیه‌ی اسکرول
        if (scrollAreaSelector) {
          const scrollArea = root.querySelector<HTMLElement>(scrollAreaSelector);
          const row = cell.closest<HTMLElement>('tr');
          if (row && scrollArea) {
            const rowRect = row.getBoundingClientRect();
            const scrollRect = scrollArea.getBoundingClientRect();
            const headerH = scrollArea.querySelector<HTMLElement>('thead')?.getBoundingClientRect().height ?? 0;
            const footerH = scrollArea.querySelector<HTMLElement>('tfoot')?.getBoundingClientRect().height ?? 0;
            const visibleTop = scrollRect.top + headerH;
            const visibleBottom = scrollRect.bottom - footerH;
            if (rowRect.bottom > visibleBottom) scrollArea.scrollTop += rowRect.bottom - visibleBottom + 8;
            else if (rowRect.top < visibleTop) scrollArea.scrollTop -= visibleTop - rowRect.top + 8;
          }
        }

        next.focus();
        if (next instanceof HTMLInputElement && next.type !== 'checkbox' && next.type !== 'radio') next.select();
        return true;
      };

      // Ctrl+Delete → حذف ردیف
      if (event.key === 'Delete' && event.ctrlKey && currentCell && onDeleteRow) {
        event.preventDefault();
        const r = Number(currentCell.dataset.gridRow);
        if (Number.isFinite(r)) onDeleteRow(r);
        return;
      }

      if (event.ctrlKey || event.metaKey) return;

      // ── Enter ──
      if (event.key === 'Enter') {
        // دکمه‌ها رفتار خودشان را دارند (اما Enter روی دکمه نباید فرم را submit کند)
        if (target.tagName === 'BUTTON' && (target as HTMLButtonElement).type !== 'submit') return;

        event.preventDefault();

        if (!currentCell) {
          // خارج از grid: به کنترل بعدی برو (بدون submit)
          focusNextFormInput(target);
          return;
        }

        const rowIndex = Number(currentCell.dataset.gridRow);
        const colIndex = Number(currentCell.dataset.gridCol);
        if (!Number.isFinite(rowIndex) || !Number.isFinite(colIndex)) return;

        // ستون بعدی در همین ردیف (ستون‌های بدون کنترل رد می‌شوند)
        for (let c = colIndex + 1; c < colCount; c++) {
          if (focusInCell(rowIndex, c)) return;
        }

        if (stayOnLastCol) return;

        // ردیف بعد
        if (focusInCell(rowIndex + 1, 0)) return;

        // ردیف بعد وجود ندارد → بساز و بعد از رندر فوکوس بده
        if (onAddRow) {
          onAddRow();
          requestAnimationFrame(() => {
            requestAnimationFrame(() => focusInCell(rowIndex + 1, 0));
          });
        }
        return;
      }

      // ── Arrows ──
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      if (!currentCell) return;

      // در inputهای متنی، چپ/راست باید caret را حرکت دهند مگر در ابتدا/انتهای متن
      if (
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        target instanceof HTMLInputElement &&
        ['text', 'number', 'search', 'tel', ''].includes(target.type)
      ) {
        const atStart = target.selectionStart === 0 && target.selectionEnd === 0;
        const atEnd = target.selectionStart === target.value.length && target.selectionEnd === target.value.length;
        // RTL: ← به سمت ستون بعدی (انتهای متن)، → به ستون قبلی (ابتدای متن)
        if (event.key === 'ArrowLeft' && !atEnd) return;
        if (event.key === 'ArrowRight' && !atStart) return;
      }

      // در select، بالا/پایین گزینه عوض می‌کند — دخالت نکن
      if (target instanceof HTMLSelectElement && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) return;

      event.preventDefault();
      const rowIndex = Number(currentCell.dataset.gridRow);
      const colIndex = Number(currentCell.dataset.gridCol);
      if (!Number.isFinite(rowIndex) || !Number.isFinite(colIndex)) return;

      if (event.key === 'ArrowUp') { focusInCell(rowIndex - 1, colIndex); return; }
      if (event.key === 'ArrowDown') { focusInCell(rowIndex + 1, colIndex); return; }
      // RTL: ← = ستون بعدی، → = ستون قبلی
      focusInCell(rowIndex, event.key === 'ArrowLeft' ? colIndex + 1 : colIndex - 1);
    },
    [colCount, onAddRow, onDeleteRow, onSubmit, scrollAreaSelector, stayOnLastCol],
  );
}
