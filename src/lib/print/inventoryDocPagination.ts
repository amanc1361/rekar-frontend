/**
 * صفحه‌بندی اسناد انبار (رسید/حواله/انتقال) برای چاپ
 *
 * هر سطر شامل: quantity, unit_cost, total_cost. مجموع‌ها همین سه هستند.
 *
 * طرح:
 *   صفحه ۱: Header + meta + warehouses + جدول
 *   صفحات میانی: Header + جدول با «نقل از قبل»
 *   صفحه آخر: Header + جدول + جمع کل + امضاها (تحویل‌گیرنده + تحویل‌دهنده + انباردار)
 */
import { paginate } from './paginate';

export type InventoryLineLike = {
  id: string;
  line_no: number;
  quantity: string | number;
  unit_cost: string | number;
  total_cost: string | number;
  description?: string;
};

export type InventoryTotals = {
  quantity: number;
  totalCost: number;
};

export type InventoryPage<L extends InventoryLineLike> = {
  rows: L[];
  startIndex: number;
  carryFromPrev: InventoryTotals;
  pageTotals: InventoryTotals;
  carryToNext: InventoryTotals;
  isFirst: boolean;
  isLast: boolean;
};

const ZERO: InventoryTotals = { quantity: 0, totalCost: 0 };

function n(v: string | number): number {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function rowCost(line: InventoryLineLike): number {
  const descLen = (line.description || '').length;
  if (descLen > 80) return 1.4;
  if (descLen > 40) return 1.15;
  return 1;
}

function sumLines(lines: InventoryLineLike[]): InventoryTotals {
  return lines.reduce<InventoryTotals>((acc, l) => ({
    quantity: acc.quantity + n(l.quantity),
    totalCost: acc.totalCost + n(l.total_cost),
  }), { ...ZERO });
}

function add(a: InventoryTotals, b: InventoryTotals): InventoryTotals {
  return { quantity: a.quantity + b.quantity, totalCost: a.totalCost + b.totalCost };
}

export function paginateInventoryDoc<L extends InventoryLineLike>(
  lines: L[],
  opts: {
    firstPageCapacity?: number;
    middlePageCapacity?: number;
    lastPageCapacity?: number;
  } = {},
): InventoryPage<L>[] {
  const firstPageCapacity = opts.firstPageCapacity ?? 16;
  const middlePageCapacity = opts.middlePageCapacity ?? 24;
  const lastPageCapacity = opts.lastPageCapacity ?? 14;

  const pages = paginate(lines, {
    rowCost,
    firstPageCapacity,
    middlePageCapacity,
    lastPageCapacity,
  });

  let carry: InventoryTotals = { ...ZERO };
  return pages.map<InventoryPage<L>>((p, i) => {
    const carryFromPrev = carry;
    const pageTotals = sumLines(p.rows);
    const carryToNext = add(carryFromPrev, pageTotals);
    carry = carryToNext;
    return {
      rows: p.rows,
      startIndex: p.startIndex,
      carryFromPrev,
      pageTotals,
      carryToNext,
      isFirst: i === 0,
      isLast: i === pages.length - 1,
    };
  });
}

/**
 * ساخت صفحات از روی محدوده‌های اندازه‌گیری‌شده (خروجی useMeasuredPagination).
 * این تابع جایگزین خروجی paginateInventoryDoc می‌شود وقتی صفحه‌بندی واقعی
 * (measured) به‌جای تخمینی استفاده می‌شود.
 */
export function buildInventoryPagesFromRanges<L extends InventoryLineLike>(
  lines: L[],
  ranges: { start: number; end: number; isFirst: boolean; isLast: boolean }[],
): InventoryPage<L>[] {
  if (lines.length === 0) {
    return [{
      rows: [], startIndex: 0,
      carryFromPrev: { ...ZERO }, pageTotals: { ...ZERO }, carryToNext: { ...ZERO },
      isFirst: true, isLast: true,
    }];
  }
  if (ranges.length === 0) {
    const pageTotals = sumLines(lines);
    return [{
      rows: lines, startIndex: 0,
      carryFromPrev: { ...ZERO }, pageTotals, carryToNext: pageTotals,
      isFirst: true, isLast: true,
    }];
  }
  let carry: InventoryTotals = { ...ZERO };
  return ranges.map<InventoryPage<L>>((r, i) => {
    const rows = lines.slice(r.start, r.end);
    const carryFromPrev = carry;
    const pageTotals = sumLines(rows);
    const carryToNext = add(carryFromPrev, pageTotals);
    carry = carryToNext;
    return {
      rows,
      startIndex: r.start,
      carryFromPrev,
      pageTotals,
      carryToNext,
      isFirst: i === 0,
      isLast: i === ranges.length - 1,
    };
  });
}
