'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

export type MeasuredPageRange = {
  start: number;
  end: number;
  isFirst: boolean;
  isLast: boolean;
};

export type MeasuredPaginationOpts = {
  firstBodyHeight: number;
  middleBodyHeight: number;
  lastBodyHeight: number;
  carryRowHeight?: number;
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
    setReady(false);

    if (rowCount === 0) {
      setPages([{ start: 0, end: 0, isFirst: true, isLast: true }]);
      setReady(true);
      return;
    }

    const body = measureRef.current;
    if (!body) return;

    const rowEls = Array.from(body.querySelectorAll<HTMLElement>('[data-measure-row]'));
    if (rowEls.length !== rowCount) return;

    const heights = rowEls.map((el) => el.getBoundingClientRect().height || 24);
    const carryH = opts.carryRowHeight ?? 30;
    const footerH = opts.footerRowsHeight ?? 60;

    const fitRows = (start: number, availableHeight: number) => {
      let used = 0;
      let end = start;

      while (end < rowCount) {
        const h = heights[end];
        if (end > start && used + h > availableHeight) break;
        used += h;
        end++;
      }

      return end === start ? start + 1 : end;
    };

    const result: MeasuredPageRange[] = [];
    let cursor = 0;
    let pageIndex = 0;

    while (cursor < rowCount) {
      const isFirst = pageIndex === 0;
      const start = cursor;

      let regularAvail = isFirst ? opts.firstBodyHeight : opts.middleBodyHeight;
      let lastAvail = isFirst
        ? Math.min(opts.firstBodyHeight, opts.lastBodyHeight)
        : opts.lastBodyHeight;

      if (!isFirst) {
        regularAvail -= carryH;
        lastAvail -= carryH;
      }

      const endIfLast = fitRows(start, lastAvail);
      if (endIfLast >= rowCount) {
        result.push({ start, end: rowCount, isFirst, isLast: true });
        cursor = rowCount;
        break;
      }

      cursor = fitRows(start, regularAvail - footerH);
      if (cursor >= rowCount) {
        cursor = Math.max(start + 1, rowCount - 1);
      }
      result.push({ start, end: cursor, isFirst, isLast: false });
      pageIndex++;
    }

    setPages(result);
    setReady(true);
  }, [
    rowCount,
    opts.firstBodyHeight,
    opts.middleBodyHeight,
    opts.lastBodyHeight,
    opts.carryRowHeight,
    opts.footerRowsHeight,
  ]);

  return { measureRef, pages, ready };
}
