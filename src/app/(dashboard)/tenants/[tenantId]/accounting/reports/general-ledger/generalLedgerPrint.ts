import type { GLReport, GLRow } from '@/types/api';

export type GeneralLedgerPrintCarry = {
  debit: number;
  credit: number;
  balance: number;
};

export type GeneralLedgerPrintPage = {
  rows: GLRow[];
  /** نقل از صفحه قبل (debit/credit تجمعی + مانده ابتدای صفحه) */
  carryForward: GeneralLedgerPrintCarry;
  /** جمع گردش این صفحه (نه تجمعی) */
  pageTotals: GeneralLedgerPrintCarry;
  /** نقل به صفحه بعد (debit/credit تجمعی + مانده پایان صفحه) */
  carryToNext: GeneralLedgerPrintCarry;
};

const ZERO_CARRY: GeneralLedgerPrintCarry = {
  debit: 0,
  credit: 0,
  balance: 0,
};

function toNumber(value: string | number): number {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

export function getGeneralLedgerReportTotals(report: GLReport): GeneralLedgerPrintCarry {
  return {
    debit: toNumber(report.total_debit),
    credit: toNumber(report.total_credit),
    balance: toNumber(report.closing_balance),
  };
}

function sumPageRows(rows: GLRow[]): { debit: number; credit: number } {
  let debit = 0;
  let credit = 0;
  for (const r of rows) {
    debit += toNumber(r.debit);
    credit += toNumber(r.credit);
  }
  return { debit, credit };
}

export function paginateGeneralLedgerForPrint(
  report: GLReport,
  firstPageCapacity = 18,
  otherPageCapacity = 17
): GeneralLedgerPrintPage[] {
  const openingBalance = toNumber(report.opening_balance);
  const openingCarry: GeneralLedgerPrintCarry = { debit: 0, credit: 0, balance: openingBalance };

  if (report.rows.length === 0) {
    return [{ rows: [], carryForward: openingCarry, pageTotals: ZERO_CARRY, carryToNext: openingCarry }];
  }

  const pages: GeneralLedgerPrintPage[] = [];
  let carryForward = openingCarry;
  let cursor = 0;
  let capacity = firstPageCapacity;

  while (cursor < report.rows.length) {
    const rows = report.rows.slice(cursor, cursor + capacity);
    const pageSum = sumPageRows(rows);
    const lastRow = rows[rows.length - 1];
    const pageTotals: GeneralLedgerPrintCarry = {
      debit: pageSum.debit,
      credit: pageSum.credit,
      balance: 0, // برای جمع صفحه مانده کاربرد ندارد
    };
    const carryToNext: GeneralLedgerPrintCarry = {
      debit: carryForward.debit + pageSum.debit,
      credit: carryForward.credit + pageSum.credit,
      balance: toNumber(lastRow.running_balance),
    };
    pages.push({ rows, carryForward, pageTotals, carryToNext });
    carryForward = carryToNext;
    cursor += rows.length;
    capacity = otherPageCapacity;
  }

  return pages;
}

// buildGeneralLedgerPagesFromRanges — ساخت صفحات از محدوده‌های اندازه‌گیری‌شده
export function buildGeneralLedgerPagesFromRanges(
  report: GLReport,
  ranges: { start: number; end: number }[],
): GeneralLedgerPrintPage[] {
  const openingBalance = toNumber(report.opening_balance);
  const openingCarry: GeneralLedgerPrintCarry = { debit: 0, credit: 0, balance: openingBalance };

  if (report.rows.length === 0) {
    return [{ rows: [], carryForward: openingCarry, pageTotals: ZERO_CARRY, carryToNext: openingCarry }];
  }
  if (ranges.length === 0) {
    const pageSum = sumPageRows(report.rows);
    const lastRow = report.rows[report.rows.length - 1];
    const carryToNext: GeneralLedgerPrintCarry = {
      debit: pageSum.debit, credit: pageSum.credit, balance: toNumber(lastRow.running_balance),
    };
    return [{ rows: report.rows, carryForward: openingCarry, pageTotals: { ...pageSum, balance: 0 }, carryToNext }];
  }

  const pages: GeneralLedgerPrintPage[] = [];
  let carryForward = openingCarry;
  for (const r of ranges) {
    const rows = report.rows.slice(r.start, r.end);
    if (rows.length === 0) continue;
    const pageSum = sumPageRows(rows);
    const lastRow = rows[rows.length - 1];
    const carryToNext: GeneralLedgerPrintCarry = {
      debit: carryForward.debit + pageSum.debit,
      credit: carryForward.credit + pageSum.credit,
      balance: toNumber(lastRow.running_balance),
    };
    pages.push({ rows, carryForward, pageTotals: { ...pageSum, balance: 0 }, carryToNext });
    carryForward = carryToNext;
  }
  return pages;
}
