'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';

type Options<T> = {
  /** گزینه‌های نمایش‌داده‌شده در لیست (به همان ترتیبِ رندر) */
  items: T[];
  /** آیا لیست باز است */
  isOpen: boolean;
  /** انتخاب گزینه با Enter */
  onSelect: (item: T) => void;
  /** باز کردن لیست وقتی کاربر فلش پایین می‌زند */
  onOpen?: () => void;
  /** بستن با Escape یا Tab */
  onClose?: () => void;
  /**
   * با تغییر این مقدار (معمولاً متن جستجو) هایلایت به گزینه‌ی اول برمی‌گردد.
   * نباید به آرایه‌ی items تکیه کرد: اگر والد آرایه را در هر رندر بسازد،
   * هر بار افکت اجرا می‌شود و هایلایت همان اول می‌ماند — یعنی فلش‌ها کار
   * نمی‌کنند (در تست مرورگر دیده شد).
   */
  resetKey?: unknown;
};

/**
 * useTypeaheadNav — ناوبری کیبورد برای فیلدهای جستجوی کشویی (autocomplete).
 *
 * قبلاً انتخاب گزینه فقط با ماوس ممکن بود؛ کاربری که با کیبورد کار می‌کند
 * مجبور بود وسط ثبت فاکتور دست از کیبورد بردارد. این هوک رفتار استاندارد را
 * می‌دهد: ↓/↑ جابه‌جایی، Enter انتخاب، Esc بستن، Home/End ابتدا و انتها.
 *
 * استفاده: onKeyDown را به input بدهید، و برای هر گزینه
 * `ref={setOptionRef(i)}`، `aria-selected` و استایل highlight را بگذارید.
 */
export function useTypeaheadNav<T>({ items, isOpen, onSelect, onOpen, onClose, resetKey }: Options<T>) {
  const [highlighted, setHighlighted] = useState(0);
  const optionRefs = useRef<Array<HTMLElement | null>>([]);

  // با عوض‌شدن متن جستجو، هایلایت برمی‌گردد به اولین گزینه
  useEffect(() => {
    setHighlighted(0);
  }, [resetKey]);

  // اگر فهرست کوتاه‌تر شد، هایلایت از انتها بیرون نزند
  useEffect(() => {
    setHighlighted((i) => (i > items.length - 1 ? 0 : i));
  }, [items.length]);

  useEffect(() => {
    if (!isOpen) setHighlighted(0);
  }, [isOpen]);

  // گزینه‌ی هایلایت‌شده همیشه در دید بماند
  useEffect(() => {
    if (!isOpen) return;
    optionRefs.current[highlighted]?.scrollIntoView({ block: 'nearest' });
  }, [highlighted, isOpen]);

  const setOptionRef = useCallback(
    (index: number) => (node: HTMLElement | null) => {
      optionRefs.current[index] = node;
    },
    [],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const last = items.length - 1;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          event.stopPropagation();
          if (!isOpen) {
            onOpen?.();
            return;
          }
          setHighlighted((i) => (last < 0 ? 0 : i >= last ? 0 : i + 1));
          return;

        case 'ArrowUp':
          event.preventDefault();
          event.stopPropagation();
          if (!isOpen) {
            onOpen?.();
            return;
          }
          setHighlighted((i) => (last < 0 ? 0 : i <= 0 ? last : i - 1));
          return;

        case 'Home':
          if (!isOpen) return;
          event.preventDefault();
          setHighlighted(0);
          return;

        case 'End':
          if (!isOpen || last < 0) return;
          event.preventDefault();
          setHighlighted(last);
          return;

        case 'Enter': {
          const item = items[highlighted];
          if (!isOpen || !item) return;
          // جلوی ثبت زودهنگام فرم را هم می‌گیرد
          event.preventDefault();
          event.stopPropagation();
          onSelect(item);
          return;
        }

        case 'Escape':
          if (!isOpen) return;
          event.preventDefault();
          event.stopPropagation();
          onClose?.();
          return;

        case 'Tab':
          if (isOpen) onClose?.();
          return;

        default:
      }
    },
    [items, isOpen, highlighted, onSelect, onOpen, onClose],
  );

  return { highlighted, setHighlighted, setOptionRef, onKeyDown };
}
