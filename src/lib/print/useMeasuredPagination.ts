'use client';

import { useLayoutEffect, useRef, useState, type RefObject, useMemo } from 'react';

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
  sampleThreshold?: number;
  rowTexts?: string[];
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

// ── نمونه‌برداری برای گزارش‌های بزرگ ──────────────────────────

let _ctx: CanvasRenderingContext2D | null = null;

/** getCtx — کانتکست canvas مشترک برای اندازه‌گیری متن بدون دست‌زدن به DOM */
function getCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!_ctx) _ctx = document.createElement('canvas').getContext('2d');
  return _ctx;
}

/** countWrappedLines — تعداد خطوط یک متن در عرض مشخص (شکست روی فاصله) */
function countWrappedLines(ctx: CanvasRenderingContext2D, text: string, width: number): number {
  if (!text || width <= 0) return 1;
  const words = text.split(/\s+/);
  let lines = 1;
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (ctx.measureText(next).width > width) {
      lines++;
      cur = w;
    } else {
      cur = next;
    }
  }
  return lines;
}

/**
 * pickSampleIndices — انتخاب ردیف‌های نماینده برای اندازه‌گیری.
 * چند ردیف پخش‌شده در طول گزارش + بلندترین متن‌ها (که ارتفاع بیشینه را می‌دهند).
 */
function pickSampleIndices(rowCount: number, rowTexts?: string[]): number[] {
  if (rowCount <= SAMPLE_SIZE) return Array.from({ length: rowCount }, (_, i) => i);
  const picked = new Set<number>();
  const step = Math.max(1, Math.floor(rowCount / Math.ceil(SAMPLE_SIZE / 2)));
  for (let i = 0; i < rowCount && picked.size < SAMPLE_SIZE / 2; i += step) picked.add(i);
  if (rowTexts && rowTexts.length === rowCount) {
    const byLen = rowTexts
      .map((t, i) => [t?.length ?? 0, i] as const)
      .sort((a, b) => b[0] - a[0]);
    for (const [, i] of byLen) {
      if (picked.size >= SAMPLE_SIZE) break;
      picked.add(i);
    }
  }
  picked.add(0);
  picked.add(rowCount - 1);
  return Array.from(picked).sort((a, b) => a - b);
}

const SAMPLE_SIZE = 24;
const DEFAULT_THRESHOLD = 400;

export function useMeasuredPagination(
  rowCount: number,
  opts: MeasuredPaginationOpts,
): {
  measureRef: RefObject<HTMLTableSectionElement | null>;
  measureIndices: number[];
  pages: MeasuredPageRange[];
  ready: boolean;
} {
  const measureRef = useRef<HTMLTableSectionElement | null>(null);
  const [pages, setPages] = useState<MeasuredPageRange[]>([]);
  const [ready, setReady] = useState(false);

  const threshold = opts.sampleThreshold ?? DEFAULT_THRESHOLD;
  const useSampling = rowCount > threshold;
  const measureIndices = useMemo(
    () => (useSampling ? pickSampleIndices(rowCount, opts.rowTexts) : Array.from({ length: rowCount }, (_, i) => i)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rowCount, useSampling, opts.rowTexts?.length],
  );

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
    if (rowEls.length !== measureIndices.length) return;

    if (!useSampling) {
      setPages(calculatePageRanges(rowEls, rowCount, opts));
      setReady(true);
      return;
    }

    // کالیبره‌کردن ارتفاع پایه و ارتفاع هر خط از نمونه‌ها، سپس تخمین بقیه با canvas
    const sampleH = rowEls.map((el) => el.getBoundingClientRect().height || 24);
    const first = rowEls[0];
    const ctx = getCtx();
    const width = first?.getBoundingClientRect().width || 600;
    if (ctx && first) {
      const cs = window.getComputedStyle(first);
      ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
    }
    const linesOf = (idx: number) => {
      const t = opts.rowTexts?.[idx] ?? '';
      return ctx ? Math.max(1, countWrappedLines(ctx, t, width)) : 1;
    };
    const sampleL = measureIndices.map(linesOf);
    const minL = Math.min(...sampleL), maxL = Math.max(...sampleL);
    const minH = Math.min(...sampleH), maxH = Math.max(...sampleH);
    const lineH = maxL > minL ? (maxH - minH) / (maxL - minL) : 0;
    const baseH = minH - lineH * (minL - 1);

    const estimated = Array.from({ length: rowCount }, (_, i) => {
      const pos = measureIndices.indexOf(i);
      const h = pos >= 0 ? sampleH[pos] : baseH + lineH * (linesOf(i) - 1);
      return { getBoundingClientRect: () => ({ height: h }) };
    });
    setPages(calculatePageRanges(estimated as unknown as HTMLElement[], rowCount, opts));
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

  return { measureRef, measureIndices, pages, ready };
}
