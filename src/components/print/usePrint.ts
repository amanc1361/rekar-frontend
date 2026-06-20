'use client';

import { useCallback } from 'react';

type UsePrintOptions = {
  /** Custom title set as document.title during print (becomes default filename) */
  documentTitle?: string;
};

/**
 * usePrint — کوچک‌ترین hook برای trigger چاپ
 *
 * window.print() را با document.title موقت صدا می‌زند.
 * در مرورگرهای مدرن، title به عنوان نام پیش‌فرض فایل PDF استفاده می‌شود.
 */
export function usePrint(options: UsePrintOptions = {}) {
  const print = useCallback(() => {
    if (typeof window === 'undefined') return;

    const originalTitle = document.title;
    if (options.documentTitle) {
      document.title = options.documentTitle;
    }

    // small delay برای render layout اگر نیاز است
    requestAnimationFrame(() => {
      window.print();
      // بازگردانی title بعد از print
      setTimeout(() => {
        document.title = originalTitle;
      }, 100);
    });
  }, [options.documentTitle]);

  return print;
}
