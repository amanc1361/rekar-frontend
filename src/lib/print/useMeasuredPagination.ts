'use client';

import { useState, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * useMeasuredPagination — صفحه‌بندی بر اساس اندازه‌گیری واقعی ارتفاع سطرها
 *
 * مشکل صفحه‌بندی تخمینی: تعداد سطر هر صفحه حدس زده می‌شود و اگر شرح کالا
 * بلند باشد یا فونت/زبان ارتفاع را تغییر دهد، سطرها از کادر A4 بیرون می‌زنند و
 * با overflow:hidden بریده می‌شوند → داده‌ی حسابداری ناقص چاپ می‌شود.
 *
 * این هوک یک پاس اندازه‌گیری (off-screen) انجام می‌دهد: همه‌ی سطرها را یک‌بار
 * رندر می‌کند، ارتفاع واقعی هرکدام را می‌خواند، و بر اساس ارتفاع قابل‌استفاده‌ی
 * بدنه‌ی هر صفحه، نقاط شکست دقیق را محاسبه می‌کند. بدین‌ترتیب هیچ سطری بریده
 * نمی‌شود و «نقل/جمع صفحه» در جای درست می‌نشیند.
 *
 * استفاده:
 *   const { measureRef, pages, ready } = useMeasuredPagination(rows.length, {
 *     firstBodyHeight, middleBodyHeight, lastBodyHeight, overheadFirst, overheadLast,
 *   });
 *   // ابتدا یک‌بار با measureRef سطرها را نامرئی رندر کن؛ سپس pages آماده می‌شود.
 */

export type MeasuredPageRange = {
  start: number; // اندیس اولین سطر (شامل)
  end: number;   // اندیس آخرین سطر + ۱ (انتها انحصاری)
  isFirst: boolean;
  isLast: boolean;
};

export type MeasuredPaginationOpts = {
  /** ارتفاع قابل‌استفاده‌ی بدنه در صفحه‌ی اول (px) — کمتر، چون header/meta جا می‌گیرند */
  firstBodyHeight: number;
  /** ارتفاع قابل‌استفاده‌ی بدنه در صفحات میانی (px) */
  middleBodyHeight: number;
  /** ارتفاع قابل‌استفاده‌ی بدنه در صفحه‌ی آخر (px) — کمتر، چون جمع/امضا جا می‌گیرند */
  lastBodyHeight: number;
  /** ارتفاع ردیف «نقل از قبل» که در ابتدای صفحات غیر اول اضافه می‌شود (px) */
  carryRowHeight?: number;
  /** ارتفاع دو ردیف «جمع صفحه + نقل به بعد» در پایان صفحات غیرآخر (px) */
  footerRowsHeight?: number;
};

export function useMeasuredPagination(
  rowCount: number,
  opts: MeasuredPaginationOpts,
): {
  measureRef: RefObject<HTMLTableSectionElement | null>;
  pages: MeasuredPageRange[];
  ready: boolean;
} {
  const measureRef = useRef<HTMLTableSectionElement | null>(null);
  const [pages, setPages] = useState<MeasuredPageRange[]>([]);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    if (rowCount === 0) {
      setPages([{ start: 0, end: 0, isFirst: true, isLast: true }]);
      setReady(true);
      return;
    }
    const body = measureRef.current;
    if (!body) return;

    // ارتفاع واقعی هر سطر اندازه‌گیری‌شده
    const rowEls = Array.from(body.querySelectorAll<HTMLElement>('[data-measure-row]'));
    if (rowEls.length !== rowCount) return;
    const heights = rowEls.map((el) => el.getBoundingClientRect().height || 24);

    const carryH = opts.carryRowHeight ?? 30;
    const footerH = opts.footerRowsHeight ?? 60;

    const result: MeasuredPageRange[] = [];
    let cursor = 0;
    let pageIndex = 0;

    while (cursor < rowCount) {
      const isFirstPage = pageIndex === 0;
      // ارتفاع پایه‌ی قابل‌استفاده برای این صفحه
      let avail = isFirstPage ? opts.firstBodyHeight : opts.middleBodyHeight;
      // اگر صفحه‌ی اول نیست، یک ردیف «نقل از قبل» فضا می‌گیرد
      if (!isFirstPage) avail -= carryH;

      const start = cursor;
      let used = 0;
      // ابتدا فرض می‌کنیم این صفحه آخرین نیست → باید جا برای footer (جمع+نقل) بگذاریم.
      // اما اگر همه‌ی سطرهای باقی‌مانده جا شوند، صفحه‌ی آخر است و footer لازم نیست.
      while (cursor < rowCount) {
        const h = heights[cursor];
        if (cursor > start && used + h > avail) break;
        used += h;
        cursor++;
      }

      // اگر هنوز سطر باقی مانده، این صفحه آخر نیست → باید footer جا می‌گرفت.
      // دوباره با ارتفاع کم‌شده برای footer بررسی کن (ممکن است یک سطر عقب برود).
      if (cursor < rowCount) {
        let used2 = 0;
        let c2 = start;
        const availWithFooter = avail - footerH;
        while (c2 < rowCount) {
          const h = heights[c2];
          if (c2 > start && used2 + h > availWithFooter) break;
          used2 += h;
          c2++;
        }
        // حداقل یک سطر در هر صفحه
        if (c2 === start) c2 = start + 1;
        cursor = c2;
      }

      result.push({ start, end: cursor, isFirst: isFirstPage, isLast: false });
      pageIndex++;
    }

    if (result.length > 0) {
      result[result.length - 1].isLast = true;
    }
    setPages(result);
    setReady(true);
  }, [rowCount, opts.firstBodyHeight, opts.middleBodyHeight, opts.lastBodyHeight, opts.carryRowHeight, opts.footerRowsHeight]);

  return { measureRef, pages, ready };
}
