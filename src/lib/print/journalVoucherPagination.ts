/**
 * صفحه‌بندی سند حسابداری (Journal Voucher) برای چاپ
 *
 * طرح:
 *   صفحه ۱: Header (logo/شماره/تاریخ) + meta + شرح + جدول سطرها
 *   صفحات میانی: Header (کوچک‌تر) + جدول سطرها (با «نقل از قبل»)
 *   صفحه آخر: Header + جدول + «جمع کل» + مبلغ به حروف + امضاها + footer
 *
 * هر سطر هزینه ۱ دارد. سطرهای با شرح بلند هزینه ۱.۵ (تخمینی).
 * ظرفیت‌ها تخمینی هستند و بر مبنای A4 portrait با padding 14mm استاندارد.
 */
import type { JournalLine } from '@/types/api';
import { paginate, type PaginatedPage } from './paginate';

export type JournalVoucherPageTotals = {
  debit: number;
  credit: number;
};

export type JournalVoucherPage = {
  rows: JournalLine[];
  startIndex: number;
  /** جمع تجمعی تا قبل از این صفحه (که در سطر "نقل از صفحه قبل" نمایش داده می‌شود) */
  carryFromPrev: JournalVoucherPageTotals;
  /** جمع همین صفحه (که در سطر "جمع صفحه" در پایین نمایش داده می‌شود) */
  pageTotals: JournalVoucherPageTotals;
  /** جمع تجمعی تا انتهای این صفحه (که در سطر "نقل به صفحه بعد" نمایش داده می‌شود) */
  carryToNext: JournalVoucherPageTotals;
  isFirst: boolean;
  isLast: boolean;
};

const ZERO: JournalVoucherPageTotals = { debit: 0, credit: 0 };

function num(s: string | number | null | undefined): number {
  const n = Number(s ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function rowCost(line: JournalLine): number {
  // سطر معمولی هزینه ۱ دارد. اگر شرح طولانی یا dimensions دارد، هزینه بیشتر.
  const descLen = (line.description || '').length;
  const hasDimensions = (line.dimensions ?? []).length > 0;
  if (descLen > 80 || hasDimensions) return 1.5;
  if (descLen > 40) return 1.2;
  return 1;
}

/**
 * صفحه‌بندی سند حسابداری.
 *
 * @param lines سطرهای سند
 * @param opts ظرفیت‌ها
 */
export function paginateJournalVoucher(
  lines: JournalLine[],
  opts: {
    /** ظرفیت صفحه اول (پیش‌فرض ۱۸ — پس از header اصلی + meta + شرح کلی) */
    firstPageCapacity?: number;
    /** ظرفیت صفحات میانی (پیش‌فرض ۲۲) */
    middlePageCapacity?: number;
    /** ظرفیت صفحه آخر (پیش‌فرض ۱۲ — پس از کم کردن فضای امضا + مبلغ به حروف + footer) */
    lastPageCapacity?: number;
  } = {},
): JournalVoucherPage[] {
  const firstPageCapacity = opts.firstPageCapacity ?? 26;
  const middlePageCapacity = opts.middlePageCapacity ?? 32;
  const lastPageCapacity = opts.lastPageCapacity ?? 18;

  const pages = paginate(lines, {
    rowCost,
    firstPageCapacity,
    middlePageCapacity,
    lastPageCapacity,
  });

  // محاسبه totalها برای هر صفحه
  let runningDebit = 0;
  let runningCredit = 0;

  return pages.map<JournalVoucherPage>((page, i) => {
    const carryFromPrev: JournalVoucherPageTotals = { debit: runningDebit, credit: runningCredit };

    let pageDebit = 0;
    let pageCredit = 0;
    for (const line of page.rows) {
      pageDebit += num(line.debit);
      pageCredit += num(line.credit);
    }

    runningDebit += pageDebit;
    runningCredit += pageCredit;

    return {
      rows: page.rows,
      startIndex: page.startIndex,
      carryFromPrev,
      pageTotals: { debit: pageDebit, credit: pageCredit },
      carryToNext: { debit: runningDebit, credit: runningCredit },
      isFirst: i === 0,
      isLast: i === pages.length - 1,
    };
  });
}

export const VOUCHER_PAGE_TOTALS_ZERO = ZERO;

/**
 * ساخت صفحات از روی محدوده‌های اندازه‌گیری‌شده (خروجی useMeasuredPagination).
 * جایگزین خروجی paginateJournalVoucher وقتی صفحه‌بندی واقعی (measured) به‌جای
 * تخمینی استفاده می‌شود — همان ساختار JournalVoucherPage را برمی‌گرداند.
 */
export function buildJournalVoucherPagesFromRanges(
  lines: JournalLine[],
  ranges: { start: number; end: number; isFirst: boolean; isLast: boolean }[],
): JournalVoucherPage[] {
  if (lines.length === 0) {
    return [{
      rows: [], startIndex: 0,
      carryFromPrev: { ...ZERO }, pageTotals: { ...ZERO }, carryToNext: { ...ZERO },
      isFirst: true, isLast: true,
    }];
  }
  if (ranges.length === 0) {
    let d = 0, c = 0;
    for (const l of lines) { d += num(l.debit); c += num(l.credit); }
    return [{
      rows: lines, startIndex: 0,
      carryFromPrev: { ...ZERO }, pageTotals: { debit: d, credit: c },
      carryToNext: { debit: d, credit: c }, isFirst: true, isLast: true,
    }];
  }
  let runningDebit = 0;
  let runningCredit = 0;
  return ranges.map<JournalVoucherPage>((r, i) => {
    const rows = lines.slice(r.start, r.end);
    const carryFromPrev = { debit: runningDebit, credit: runningCredit };
    let pageDebit = 0;
    let pageCredit = 0;
    for (const l of rows) { pageDebit += num(l.debit); pageCredit += num(l.credit); }
    runningDebit += pageDebit;
    runningCredit += pageCredit;
    return {
      rows,
      startIndex: r.start,
      carryFromPrev,
      pageTotals: { debit: pageDebit, credit: pageCredit },
      carryToNext: { debit: runningDebit, credit: runningCredit },
      isFirst: i === 0,
      isLast: i === ranges.length - 1,
    };
  });
}
