/**
 * صفحه‌بندی صورت‌حساب مشتری/تأمین‌کننده برای چاپ
 *
 * توجه: ستون «مانده» در هر سطر، مانده تجمعی پس از اعمال آن سطر است.
 * بنابراین:
 *   - carryFromPrev = مانده پس از آخرین سطر صفحه قبل (= مانده ابتدای صفحه فعلی)
 *   - pageDebit/pageCredit = جمع گردش صفحه (فقط همین صفحه)
 *   - carryToNext = مانده پس از آخرین سطر این صفحه (= مانده ابتدای صفحه بعد)
 *
 * این الگو دقیقاً مطابق سنت دفترداری ایرانی است.
 */
import { paginate } from './paginate';

export type StatementEntryLike = {
  date: string;
  document_num: number;
  debit: string | number;
  credit: string | number;
  balance: string | number; // مانده تجمعی پس از این سطر
  description: string;
};

export type StatementPageTotals = {
  debit: number;
  credit: number;
};

export type StatementPage<E extends StatementEntryLike> = {
  rows: E[];
  startIndex: number;
  /** مانده پایان صفحه قبل (در سطر «نقل از صفحه قبل» نمایش داده می‌شود) */
  openingBalance: number;
  /** جمع گردش این صفحه */
  pageTotals: StatementPageTotals;
  /** مانده پایان همین صفحه (در سطر «نقل به صفحه بعد») */
  closingBalance: number;
  isFirst: boolean;
  isLast: boolean;
};

function n(v: string | number): number {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function rowCost(e: StatementEntryLike): number {
  const descLen = (e.description || '').length;
  if (descLen > 80) return 1.4;
  if (descLen > 40) return 1.15;
  return 1;
}

export function paginateStatement<E extends StatementEntryLike>(
  entries: E[],
  initialOpeningBalance: number,
  opts: {
    firstPageCapacity?: number;
    middlePageCapacity?: number;
    lastPageCapacity?: number;
  } = {},
): StatementPage<E>[] {
  const firstPageCapacity = opts.firstPageCapacity ?? 22;
  const middlePageCapacity = opts.middlePageCapacity ?? 26;
  const lastPageCapacity = opts.lastPageCapacity ?? 18;

  if (entries.length === 0) {
    return [{
      rows: [],
      startIndex: 0,
      openingBalance: initialOpeningBalance,
      pageTotals: { debit: 0, credit: 0 },
      closingBalance: initialOpeningBalance,
      isFirst: true,
      isLast: true,
    }];
  }

  const pages = paginate(entries, {
    rowCost,
    firstPageCapacity,
    middlePageCapacity,
    lastPageCapacity,
  });

  let openingBalance = initialOpeningBalance;
  return pages.map<StatementPage<E>>((p, i) => {
    let pageDebit = 0;
    let pageCredit = 0;
    for (const e of p.rows) {
      pageDebit += n(e.debit);
      pageCredit += n(e.credit);
    }
    const lastRow = p.rows[p.rows.length - 1];
    const closingBalance = lastRow ? n(lastRow.balance) : openingBalance;
    const res: StatementPage<E> = {
      rows: p.rows,
      startIndex: p.startIndex,
      openingBalance,
      pageTotals: { debit: pageDebit, credit: pageCredit },
      closingBalance,
      isFirst: i === 0,
      isLast: i === pages.length - 1,
    };
    openingBalance = closingBalance;
    return res;
  });
}

// buildStatementPagesFromRanges — ساخت صفحات از محدوده‌های اندازه‌گیری‌شده
export function buildStatementPagesFromRanges<E extends StatementEntryLike>(
  entries: E[],
  initialOpeningBalance: number,
  ranges: { start: number; end: number }[],
): StatementPage<E>[] {
  if (entries.length === 0) {
    return [{
      rows: [], startIndex: 0, openingBalance: initialOpeningBalance,
      pageTotals: { debit: 0, credit: 0 }, closingBalance: initialOpeningBalance,
      isFirst: true, isLast: true,
    }];
  }
  if (ranges.length === 0) {
    let pageDebit = 0, pageCredit = 0;
    for (const e of entries) { pageDebit += n(e.debit); pageCredit += n(e.credit); }
    const lastRow = entries[entries.length - 1];
    return [{
      rows: entries, startIndex: 0, openingBalance: initialOpeningBalance,
      pageTotals: { debit: pageDebit, credit: pageCredit },
      closingBalance: lastRow ? n(lastRow.balance) : initialOpeningBalance,
      isFirst: true, isLast: true,
    }];
  }
  let openingBalance = initialOpeningBalance;
  return ranges.map((r, i) => {
    const rows = entries.slice(r.start, r.end);
    let pageDebit = 0, pageCredit = 0;
    for (const e of rows) { pageDebit += n(e.debit); pageCredit += n(e.credit); }
    const lastRow = rows[rows.length - 1];
    const closingBalance = lastRow ? n(lastRow.balance) : openingBalance;
    const res: StatementPage<E> = {
      rows, startIndex: r.start, openingBalance,
      pageTotals: { debit: pageDebit, credit: pageCredit },
      closingBalance, isFirst: i === 0, isLast: i === ranges.length - 1,
    };
    openingBalance = closingBalance;
    return res;
  });
}
