'use client';

import { useLayoutEffect, useRef, useState, useMemo, type RefObject } from 'react';
import type { MeasuredPageRange, MeasuredPaginationOpts } from './useMeasuredPagination';

/**
 * useHybridPagination — صفحه‌بندی چاپ که برای گزارش‌های بزرگ سریع می‌ماند.
 *
 * مشکل روش قبلی (useMeasuredPagination): برای اندازه‌گیری ارتفاع، همه‌ی ردیف‌ها را
 * در DOM رندر می‌کرد و getBoundingClientRect() روی هرکدام صدا می‌زد. برای هزاران
 * ردیف این کار مرورگر را قفل می‌کند و باعث تایم‌اوت چاپ می‌شود.
 *
 * راهکار:
 *  - «کالیبراسیون»: فقط یک نمونه‌ی کوچک از ردیف‌ها (representative) واقعاً در DOM
 *    رندر و اندازه‌گیری می‌شود. از روی آن، پارامترهای دقیقِ layout (ارتفاع پایه،
 *    ارتفاع هر خط اضافه‌ی wrap، ارتفاع هدر، و عرض مؤثر متن) استخراج می‌شود.
 *  - «محاسبه»: ارتفاع بقیه‌ی ردیف‌ها با canvas.measureText و پارامترهای کالیبره‌شده
 *    حساب می‌شود (بدون رندر DOM، بدون reflow) — برای هزاران ردیف در چند میلی‌ثانیه.
 *
 * نتیجه: دقتِ هم‌تراز با اندازه‌گیری واقعی مرورگر، ولی صدها برابر سریع‌تر.
 * خروجی دقیقاً هم‌شکل useMeasuredPagination است تا جایگزین بی‌دردسر باشد.
 */

export type HybridRowSpec = {
  text: string;          // متن توضیحات ردیف (منبع اصلی wrap)
  hasHeader: boolean;    // آیا بلوک هدر گروه سند دارد
  headerText?: string;   // متن هدر (برای wrap هدر)
  hasDimension?: boolean;// آیا خط بُعد/تفصیلی اضافه دارد
};

export type HybridPaginationOpts = MeasuredPaginationOpts & {
  fontSizePx: number;
  fontFamily: string;
};

// تعداد ردیف‌های نمونه برای کالیبراسیون (کوتاه، متوسط، بلند)
const CALIB_SAMPLE = 24;

let sharedCanvas: HTMLCanvasElement | null = null;
function getCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sharedCanvas) sharedCanvas = document.createElement('canvas');
  return sharedCanvas.getContext('2d');
}

function countWrappedLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): number {
  if (!text || maxWidth <= 0) return 1;
  if (ctx.measureText(text).width <= maxWidth) return 1;
  const words = text.split(/\s+/);
  let lines = 1;
  let current = '';
  for (const word of words) {
    const test = current ? current + ' ' + word : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines++;
      if (ctx.measureText(word).width > maxWidth) {
        const extra = Math.ceil(ctx.measureText(word).width / maxWidth) - 1;
        lines += Math.max(0, extra);
        current = '';
      } else {
        current = word;
      }
    }
  }
  return lines;
}

// انتخاب نمونه‌های نماینده: کوتاه‌ترین، بلندترین و چند مورد بین آن‌ها
function pickSampleIndices(specs: HybridRowSpec[]): number[] {
  const n = specs.length;
  if (n <= CALIB_SAMPLE) return specs.map((_, i) => i);
  const byLen = specs.map((s, i) => ({ i, len: s.text.length })).sort((a, b) => a.len - b.len);
  const picks = new Set<number>();
  // نمونه‌گیری یکنواخت از طیف طول‌ها + تضمین حضور هدردار و بُعددار
  for (let k = 0; k < CALIB_SAMPLE; k++) {
    const idx = Math.floor((k / (CALIB_SAMPLE - 1)) * (byLen.length - 1));
    picks.add(byLen[idx].i);
  }
  const withHeader = specs.findIndex((s) => s.hasHeader);
  if (withHeader >= 0) picks.add(withHeader);
  const withDim = specs.findIndex((s) => s.hasDimension);
  if (withDim >= 0) picks.add(withDim);
  return Array.from(picks);
}

export function useHybridPagination(
  rowSpecs: HybridRowSpec[],
  opts: HybridPaginationOpts,
): {
  measureRef: RefObject<HTMLTableSectionElement | null>;
  sampleIndices: number[];
  pages: MeasuredPageRange[];
  ready: boolean;
} {
  const measureRef = useRef<HTMLTableSectionElement | null>(null);
  const [pages, setPages] = useState<MeasuredPageRange[]>([]);
  const [ready, setReady] = useState(false);

  const rowCount = rowSpecs.length;
  // کلید محتوایی برای تشخیص تغییر داده‌ها (بدون وابستگی به رفرنس آرایه)
  const contentKey = useMemo(
    () => `${rowCount}:${rowSpecs.reduce((s, r) => s + r.text.length + (r.hasHeader ? 1000 : 0), 0)}`,
    [rowCount, rowSpecs],
  );
  const sampleIndices = useMemo(() => pickSampleIndices(rowSpecs), [contentKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    setReady(false);

    if (rowCount === 0) {
      setPages([{ start: 0, end: 0, isFirst: true, isLast: true }]);
      setReady(true);
      return;
    }

    const ctx = getCtx();
    const body = measureRef.current;
    if (!ctx || !body) return;

    ctx.font = `${opts.fontSizePx}px ${opts.fontFamily}`;

    // ── پاس کالیبراسیون: از نمونه‌های رندرشده، پارامترهای layout را استخراج کن ──
    const sampleEls = Array.from(body.querySelectorAll<HTMLElement>('[data-measure-row]'));
    if (sampleEls.length !== sampleIndices.length) return; // هنوز رندر نشده

    // عرض مؤثر متن را از خود ناحیه‌ی توضیحات نمونه بگیر
    const firstDesc = body.querySelector<HTMLElement>('[data-measure-desc]');
    const textWidthPx = firstDesc ? firstDesc.clientWidth : 400;

    // با حل دستگاه ساده: ارتفاع = base + (lines-1)*lineH + header?*headerH + dim?*dimH
    // از نمونه‌ها میانگین base و lineH را تخمین بزن.
    let baseSum = 0, baseCount = 0;
    let lineHSum = 0, lineHCount = 0;
    let headerHSum = 0, headerHCount = 0;
    let dimHSum = 0, dimHCount = 0;

    const sampleInfo = sampleIndices.map((origIdx, k) => {
      const el = sampleEls[k];
      const h = el.getBoundingClientRect().height;
      const spec = rowSpecs[origIdx];
      const lines = countWrappedLines(ctx, spec.text, textWidthPx);
      return { h, lines, spec };
    });

    // ابتدا ردیف‌های ساده‌ی تک‌خطی بدون هدر/بُعد → base
    for (const s of sampleInfo) {
      if (s.lines === 1 && !s.spec.hasHeader && !s.spec.hasDimension) {
        baseSum += s.h; baseCount++;
      }
    }
    const base = baseCount > 0 ? baseSum / baseCount : (opts.fontSizePx * 1.55 + 12);

    // lineH از ردیف‌های چندخطی بدون هدر/بُعد
    for (const s of sampleInfo) {
      if (s.lines > 1 && !s.spec.hasHeader && !s.spec.hasDimension) {
        lineHSum += (s.h - base) / (s.lines - 1); lineHCount++;
      }
    }
    const lineH = lineHCount > 0 ? lineHSum / lineHCount : opts.fontSizePx * 1.55;

    // headerH از ردیف‌های هدردار
    for (const s of sampleInfo) {
      if (s.spec.hasHeader) {
        const headerLines = s.spec.headerText ? countWrappedLines(ctx, s.spec.headerText, textWidthPx) : 1;
        const expectedNoHeader = base + (s.lines - 1) * lineH + (s.spec.hasDimension ? 0 : 0);
        headerHSum += (s.h - expectedNoHeader - (headerLines - 1) * lineH);
        headerHCount++;
      }
    }
    const headerH = headerHCount > 0 ? Math.max(0, headerHSum / headerHCount) : base;

    // dimH از ردیف‌های بُعددار
    for (const s of sampleInfo) {
      if (s.spec.hasDimension && !s.spec.hasHeader) {
        const expected = base + (s.lines - 1) * lineH;
        dimHSum += Math.max(0, s.h - expected); dimHCount++;
      }
    }
    const dimH = dimHCount > 0 ? dimHSum / dimHCount : opts.fontSizePx;

    // ── محاسبه‌ی ارتفاع همه‌ی ردیف‌ها با پارامترهای کالیبره‌شده ──
    const heights = new Array<number>(rowCount);
    for (let i = 0; i < rowCount; i++) {
      const spec = rowSpecs[i];
      const lines = countWrappedLines(ctx, spec.text, textWidthPx);
      let h = base + (lines - 1) * lineH;
      if (spec.hasDimension) h += dimH;
      if (spec.hasHeader) {
        const headerLines = spec.headerText ? countWrappedLines(ctx, spec.headerText, textWidthPx) : 1;
        h += headerH + (headerLines - 1) * lineH;
      }
      heights[i] = h;
    }

    // ── تقسیم به صفحات (همان منطق useMeasuredPagination) ──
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
      let lastAvail = isFirst ? Math.min(opts.firstBodyHeight, opts.lastBodyHeight) : opts.lastBodyHeight;
      if (!isFirst) { regularAvail -= carryH; lastAvail -= carryH; }

      const endIfLast = fitRows(start, lastAvail);
      if (endIfLast >= rowCount) {
        result.push({ start, end: rowCount, isFirst, isLast: true });
        cursor = rowCount;
        break;
      }
      cursor = fitRows(start, regularAvail - footerH);
      if (cursor >= rowCount) cursor = Math.max(start + 1, rowCount - 1);
      result.push({ start, end: cursor, isFirst, isLast: false });
      pageIndex++;
    }

    setPages(result);
    setReady(true);
  }, [
    contentKey, sampleIndices,
    opts.firstBodyHeight, opts.middleBodyHeight, opts.lastBodyHeight,
    opts.carryRowHeight, opts.footerRowsHeight, opts.fontSizePx, opts.fontFamily,
  ]);

  return { measureRef, sampleIndices, pages, ready };
}
