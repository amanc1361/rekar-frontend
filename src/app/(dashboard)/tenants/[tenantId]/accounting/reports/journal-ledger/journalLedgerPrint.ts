import type { JLLine, JLRow } from '@/types/api';

export type JournalLedgerPrintLine = {
  entryId: string;
  documentNumber: number;
  journalNumber: number | null;
  entryDate: string;
  entryDescription: string;
  status: JLRow['status'];
  line: JLLine;
};

export type JournalLedgerPrintCarry = {
  debit: number;
  credit: number;
};

export type JournalLedgerPrintPage = {
  rows: JournalLedgerPrintLine[];
  carryForward: JournalLedgerPrintCarry;
  pageTotals: JournalLedgerPrintCarry;
  carryToNext: JournalLedgerPrintCarry;
};

export type JournalLedgerPrintTotals = JournalLedgerPrintCarry & {
  documentCount: number;
  rowCount: number;
};

const ZERO_CARRY: JournalLedgerPrintCarry = {
  debit: 0,
  credit: 0,
};

function toNumber(value: string | number): number {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

export function normalizeJournalLedgerRows(entries: JLRow[]): JournalLedgerPrintLine[] {
  return entries.flatMap((entry) =>
    entry.lines.map((line) => ({
      entryId: entry.entry_id,
      documentNumber: entry.document_number,
      journalNumber: entry.journal_number,
      entryDate: entry.entry_date,
      entryDescription: entry.description,
      status: entry.status,
      line,
    }))
  );
}

export function getJournalLedgerTotals(entries: JLRow[]): JournalLedgerPrintTotals {
  return entries.reduce<JournalLedgerPrintTotals>(
    (totals, entry) => ({
      documentCount: totals.documentCount + 1,
      rowCount: totals.rowCount + entry.lines.length,
      debit: totals.debit + entry.lines.reduce((sum, line) => sum + toNumber(line.debit), 0),
      credit: totals.credit + entry.lines.reduce((sum, line) => sum + toNumber(line.credit), 0),
    }),
    { documentCount: 0, rowCount: 0, debit: 0, credit: 0 }
  );
}

function sumRows(rows: JournalLedgerPrintLine[]): JournalLedgerPrintCarry {
  return rows.reduce<JournalLedgerPrintCarry>(
    (carry, row) => ({
      debit: carry.debit + toNumber(row.line.debit),
      credit: carry.credit + toNumber(row.line.credit),
    }),
    { debit: 0, credit: 0 },
  );
}

export function paginateJournalLedgerForPrint(
  entries: JLRow[],
  firstPageCapacity = 30,
  otherPageCapacity = 28
): JournalLedgerPrintPage[] {
  const rows = normalizeJournalLedgerRows(entries);

  if (rows.length === 0) {
    return [{ rows: [], carryForward: ZERO_CARRY, pageTotals: ZERO_CARRY, carryToNext: ZERO_CARRY }];
  }

  const pages: JournalLedgerPrintPage[] = [];
  let carryForward = ZERO_CARRY;
  let cursor = 0;
  let capacity = firstPageCapacity;

  while (cursor < rows.length) {
    const pageRows: JournalLedgerPrintLine[] = [];
    let usedCapacity = 0;
    let previousEntryId: string | null = null;

    while (cursor < rows.length) {
      const row = rows[cursor];
      const rowCost = 1 + (previousEntryId === row.entryId ? 0 : 1);
      if (pageRows.length > 0 && usedCapacity + rowCost > capacity) break;

      pageRows.push(row);
      usedCapacity += rowCost;
      previousEntryId = row.entryId;
      cursor += 1;
    }

    const pageTotals = sumRows(pageRows);
    const carryToNext: JournalLedgerPrintCarry = {
      debit: carryForward.debit + pageTotals.debit,
      credit: carryForward.credit + pageTotals.credit,
    };
    pages.push({ rows: pageRows, carryForward, pageTotals, carryToNext });
    carryForward = carryToNext;
    capacity = otherPageCapacity;
  }

  return pages;
}

// buildJournalLedgerPagesFromRanges — ساخت صفحات از روی محدوده‌های اندازه‌گیری‌شده
// (start/end به ازای هر صفحه که با useMeasuredPagination محاسبه شده‌اند).
// این تابع همان شکل JournalLedgerPrintPage را با جمع‌های نقل/انتقال درست برمی‌گرداند.
export function buildJournalLedgerPagesFromRanges(
  rows: JournalLedgerPrintLine[],
  ranges: { start: number; end: number }[],
): JournalLedgerPrintPage[] {
  if (rows.length === 0) {
    return [{ rows: [], carryForward: ZERO_CARRY, pageTotals: ZERO_CARRY, carryToNext: ZERO_CARRY }];
  }
  if (ranges.length === 0) {
    const pageTotals = sumRows(rows);
    return [{ rows, carryForward: ZERO_CARRY, pageTotals, carryToNext: pageTotals }];
  }
  const pages: JournalLedgerPrintPage[] = [];
  let carryForward = ZERO_CARRY;
  for (const r of ranges) {
    const pageRows = rows.slice(r.start, r.end);
    const pageTotals = sumRows(pageRows);
    const carryToNext: JournalLedgerPrintCarry = {
      debit: carryForward.debit + pageTotals.debit,
      credit: carryForward.credit + pageTotals.credit,
    };
    pages.push({ rows: pageRows, carryForward, pageTotals, carryToNext });
    carryForward = carryToNext;
  }
  return pages;
}
