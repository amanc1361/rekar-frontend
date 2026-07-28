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
  /** Optional capacity for the first continuation page (page 2). */
  secondBodyHeight?: number;
  middleBodyHeight: number;
  lastBodyHeight: number;
  carryRowHeight?: number;
  footerRowsHeight?: number;
  /** Set to false when the report should fill continuation pages greedily. */
  rebalanceLastTwoPages?: boolean;
};

function calculatePageRanges(
  rowEls: HTMLElement[],
  rowCount: number,
  opts: MeasuredPaginationOpts,
): MeasuredPageRange[] {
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

    let regularAvail = isFirst
      ? opts.firstBodyHeight
      : pageIndex === 1 && opts.secondBodyHeight !== undefined
        ? opts.secondBodyHeight
        : opts.middleBodyHeight;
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
      break;
    }

    cursor = fitRows(start, regularAvail - footerH);
    if (cursor >= rowCount) {
      cursor = Math.max(start + 1, rowCount - 1);
    }
    result.push({ start, end: cursor, isFirst, isLast: false });
    pageIndex++;
  }

  // A greedy split can leave only a handful of rows on the final page when
  // the remaining content is just over last-page capacity. Rebalance the last
  // two pages by measured height so both pages use the available space while
  // preserving the smaller final-page allowance for totals/signatures.
  if (result.length > 1 && opts.rebalanceLastTwoPages !== false) {
    const previousIndex = result.length - 2;
    const previous = result[previousIndex];
    const finalPage = result[result.length - 1];
    const combinedStart = previous.start;
    const combinedEnd = finalPage.end;
    const previousBodyHeight = previous.isFirst
      ? opts.firstBodyHeight
      : previousIndex === 1 && opts.secondBodyHeight !== undefined
        ? opts.secondBodyHeight
        : opts.middleBodyHeight;
    const previousCapacity =
      previousBodyHeight
      - (previous.isFirst ? 0 : carryH)
      - footerH;
    const finalCapacity = opts.lastBodyHeight - carryH;

    const heightBetween = (start: number, end: number) => {
      let total = 0;
      for (let index = start; index < end; index++) total += heights[index];
      return total;
    };

    let bestSplit: number | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let split = combinedStart + 1; split < combinedEnd; split++) {
      if (rowEls[split - 1]?.hasAttribute('data-keep-with-next')) continue;

      const previousHeight = heightBetween(combinedStart, split);
      const finalHeight = heightBetween(split, combinedEnd);
      if (previousHeight > previousCapacity || finalHeight > finalCapacity) continue;

      const utilizationDifference = Math.abs(
        previousHeight / previousCapacity - finalHeight / finalCapacity,
      );
      if (utilizationDifference < bestScore) {
        bestScore = utilizationDifference;
        bestSplit = split;
      }
    }

    if (bestSplit !== null) {
      result[previousIndex] = { ...previous, end: bestSplit };
      result[result.length - 1] = {
        start: bestSplit,
        end: combinedEnd,
        isFirst: false,
        isLast: true,
      };
    }
  }

  return result;
}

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

    setPages(calculatePageRanges(rowEls, rowCount, opts));
    setReady(true);
  }, [
    rowCount,
    opts.firstBodyHeight,
    opts.secondBodyHeight,
    opts.middleBodyHeight,
    opts.lastBodyHeight,
    opts.carryRowHeight,
    opts.footerRowsHeight,
    opts.rebalanceLastTwoPages,
  ]);

  return { measureRef, pages, ready };
}
