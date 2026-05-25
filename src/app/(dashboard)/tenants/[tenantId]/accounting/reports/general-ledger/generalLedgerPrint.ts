import type { GLReport, GLRow } from '@/types/api';

export type GeneralLedgerPrintCarry = {
  debit: number;
  credit: number;
  balance: number;
};

export type GeneralLedgerPrintPage = {
  rows: GLRow[];
  carryForward: GeneralLedgerPrintCarry;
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

export function getGeneralLedgerPageCarry(
  previousCarry: GeneralLedgerPrintCarry,
  rows: GLRow[]
): GeneralLedgerPrintCarry {
  if (rows.length === 0) return previousCarry;

  const debit = rows.reduce((sum, row) => sum + toNumber(row.debit), previousCarry.debit);
  const credit = rows.reduce((sum, row) => sum + toNumber(row.credit), previousCarry.credit);
  const lastRow = rows[rows.length - 1];

  return {
    debit,
    credit,
    balance: toNumber(lastRow.running_balance),
  };
}

export function paginateGeneralLedgerForPrint(
  report: GLReport,
  firstPageCapacity = 18,
  otherPageCapacity = 17
): GeneralLedgerPrintPage[] {
  const openingBalance = toNumber(report.opening_balance);
  const openingCarry = { ...ZERO_CARRY, balance: openingBalance };

  if (report.rows.length === 0) {
    return [{ rows: [], carryForward: openingCarry }];
  }

  const pages: GeneralLedgerPrintPage[] = [];
  let carryForward = openingCarry;
  let cursor = 0;
  let capacity = firstPageCapacity;

  while (cursor < report.rows.length) {
    const rows = report.rows.slice(cursor, cursor + capacity);
    pages.push({ rows, carryForward });
    carryForward = getGeneralLedgerPageCarry(carryForward, rows);
    cursor += rows.length;
    capacity = otherPageCapacity;
  }

  return pages;
}
