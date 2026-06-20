import type { SLGroup, SLReport } from '@/types/api';

export type SubsidiaryLedgerPrintRow = {
  key: string;
  code: string;
  name: string;
  openingBalance: number;
  debit: number;
  credit: number;
  closingBalance: number;
};

export type SubsidiaryLedgerPrintTotals = {
  openingBalance: number;
  debit: number;
  credit: number;
  closingBalance: number;
};

export type SubsidiaryLedgerPrintPage = {
  rows: SubsidiaryLedgerPrintRow[];
  /** جمع تجمعی تا قبل از این صفحه (نقل از صفحه قبل) */
  carryForward: SubsidiaryLedgerPrintTotals;
  /** جمع همین صفحه (جمع این صفحه) */
  pageTotals: SubsidiaryLedgerPrintTotals;
  /** جمع تجمعی تا پایان این صفحه (نقل به صفحه بعد) */
  carryToNext: SubsidiaryLedgerPrintTotals;
};

const ZERO_TOTALS: SubsidiaryLedgerPrintTotals = {
  openingBalance: 0,
  debit: 0,
  credit: 0,
  closingBalance: 0,
};

function toNumber(value: string | number): number {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function normalizeGroupLabel(group: SLGroup): { code: string; name: string } {
  const label = group.group_label.trim();
  const code = group.group_key.trim();

  if (!label) return { code, name: code };

  const separators = [' — ', ' - ', ' | '];
  for (const separator of separators) {
    if (label.includes(separator)) {
      const [maybeCode, ...nameParts] = label.split(separator);
      const name = nameParts.join(separator).trim();
      if (maybeCode.trim() === code && name) {
        return { code, name };
      }
    }
  }

  return { code, name: label };
}

export function normalizeSubsidiaryLedgerRows(
  report: SLReport
): SubsidiaryLedgerPrintRow[] {
  return report.groups.map((group) => {
    const label = normalizeGroupLabel(group);

    return {
      key: group.group_key,
      code: label.code,
      name: label.name,
      openingBalance: toNumber(group.opening_balance),
      debit: toNumber(group.total_debit),
      credit: toNumber(group.total_credit),
      closingBalance: toNumber(group.closing_balance),
    };
  });
}

export function getSubsidiaryLedgerRowsTotals(
  rows: SubsidiaryLedgerPrintRow[]
): SubsidiaryLedgerPrintTotals {
  return rows.reduce<SubsidiaryLedgerPrintTotals>((totals, row) => ({
    openingBalance: totals.openingBalance + row.openingBalance,
    debit: totals.debit + row.debit,
    credit: totals.credit + row.credit,
    closingBalance: totals.closingBalance + row.closingBalance,
  }), ZERO_TOTALS);
}

export function getSubsidiaryLedgerReportTotals(
  report: SLReport
): SubsidiaryLedgerPrintTotals {
  return getSubsidiaryLedgerRowsTotals(normalizeSubsidiaryLedgerRows(report));
}

export function paginateSubsidiaryLedgerForPrint(
  report: SLReport,
  firstPageCapacity = 21,
  otherPageCapacity = 20
): SubsidiaryLedgerPrintPage[] {
  const rows = normalizeSubsidiaryLedgerRows(report);
  if (rows.length === 0) {
    return [{ rows: [], carryForward: ZERO_TOTALS, pageTotals: ZERO_TOTALS, carryToNext: ZERO_TOTALS }];
  }

  const pages: SubsidiaryLedgerPrintPage[] = [];
  let carryForward = ZERO_TOTALS;
  let cursor = 0;
  let capacity = firstPageCapacity;

  while (cursor < rows.length) {
    const pageRows = rows.slice(cursor, cursor + capacity);
    const pageTotals = getSubsidiaryLedgerRowsTotals(pageRows);
    const carryToNext: SubsidiaryLedgerPrintTotals = {
      openingBalance: carryForward.openingBalance + pageTotals.openingBalance,
      debit: carryForward.debit + pageTotals.debit,
      credit: carryForward.credit + pageTotals.credit,
      closingBalance: carryForward.closingBalance + pageTotals.closingBalance,
    };
    pages.push({ rows: pageRows, carryForward, pageTotals, carryToNext });
    carryForward = carryToNext;
    cursor += pageRows.length;
    capacity = otherPageCapacity;
  }

  return pages;
}

// buildSubsidiaryLedgerPagesFromRanges — ساخت صفحات از محدوده‌های اندازه‌گیری‌شده
export function buildSubsidiaryLedgerPagesFromRanges(
  report: SLReport,
  ranges: { start: number; end: number }[],
): SubsidiaryLedgerPrintPage[] {
  const rows = normalizeSubsidiaryLedgerRows(report);
  if (rows.length === 0) {
    return [{ rows: [], carryForward: ZERO_TOTALS, pageTotals: ZERO_TOTALS, carryToNext: ZERO_TOTALS }];
  }
  if (ranges.length === 0) {
    const pageTotals = getSubsidiaryLedgerRowsTotals(rows);
    return [{ rows, carryForward: ZERO_TOTALS, pageTotals, carryToNext: pageTotals }];
  }
  const pages: SubsidiaryLedgerPrintPage[] = [];
  let carryForward = ZERO_TOTALS;
  for (const r of ranges) {
    const pageRows = rows.slice(r.start, r.end);
    if (pageRows.length === 0) continue;
    const pageTotals = getSubsidiaryLedgerRowsTotals(pageRows);
    const carryToNext: SubsidiaryLedgerPrintTotals = {
      openingBalance: carryForward.openingBalance + pageTotals.openingBalance,
      debit: carryForward.debit + pageTotals.debit,
      credit: carryForward.credit + pageTotals.credit,
      closingBalance: carryForward.closingBalance + pageTotals.closingBalance,
    };
    pages.push({ rows: pageRows, carryForward, pageTotals, carryToNext });
    carryForward = carryToNext;
  }
  return pages;
}