import type { AccountType, TrialBalanceReport, TrialBalanceRow } from '@/types/api';

export type TrialBalanceNumericTotals = {
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
};

export type TrialBalancePrintItem =
  | { kind: 'group'; key: AccountType; label: string }
  | { kind: 'row'; row: TrialBalanceRow };

export type TrialBalancePrintPage = {
  items: TrialBalancePrintItem[];
  /** نقل از صفحه قبل (تجمعی تا انتهای صفحه قبل) */
  carryForward: TrialBalanceNumericTotals;
  /** جمع همین صفحه (فقط سطرهای این صفحه) */
  pageTotals: TrialBalanceNumericTotals;
  /** نقل به صفحه بعد (تجمعی تا پایان این صفحه) */
  carryToNext: TrialBalanceNumericTotals;
};

const ZERO_TOTALS: TrialBalanceNumericTotals = {
  openingDebit: 0,
  openingCredit: 0,
  periodDebit: 0,
  periodCredit: 0,
  closingDebit: 0,
  closingCredit: 0,
};

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  asset: 'دارایی‌ها',
  liability: 'بدهی‌ها',
  equity: 'حقوق صاحبان سهام',
  revenue: 'درآمدها',
  expense: 'هزینه‌ها',
  contra_asset: 'کاهنده دارایی‌ها',
  contra_revenue: 'کاهنده درآمدها',
  control: 'حساب‌های کنترلی',
  memorandum: 'حساب‌های انتظامی',
};

export function getTrialBalanceGroupLabel(accountType: AccountType): string {
  return ACCOUNT_TYPE_LABELS[accountType] ?? 'سایر حساب‌ها';
}

function toNumber(value: string): number {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

export function getTrialBalanceRowTotals(row: TrialBalanceRow): TrialBalanceNumericTotals {
  return {
    openingDebit: toNumber(row.opening_debit),
    openingCredit: toNumber(row.opening_credit),
    periodDebit: toNumber(row.period_debit),
    periodCredit: toNumber(row.period_credit),
    closingDebit: toNumber(row.closing_debit),
    closingCredit: toNumber(row.closing_credit),
  };
}

export function addTrialBalanceTotals(
  first: TrialBalanceNumericTotals,
  second: TrialBalanceNumericTotals
): TrialBalanceNumericTotals {
  return {
    openingDebit: first.openingDebit + second.openingDebit,
    openingCredit: first.openingCredit + second.openingCredit,
    periodDebit: first.periodDebit + second.periodDebit,
    periodCredit: first.periodCredit + second.periodCredit,
    closingDebit: first.closingDebit + second.closingDebit,
    closingCredit: first.closingCredit + second.closingCredit,
  };
}

export function getTrialBalanceReportTotals(
  report: TrialBalanceReport
): TrialBalanceNumericTotals {
  return {
    openingDebit: toNumber(report.total_opening_debit),
    openingCredit: toNumber(report.total_opening_credit),
    periodDebit: toNumber(report.total_period_debit),
    periodCredit: toNumber(report.total_period_credit),
    closingDebit: toNumber(report.total_closing_debit),
    closingCredit: toNumber(report.total_closing_credit),
  };
}

export function buildTrialBalancePrintItems(rows: TrialBalanceRow[]): TrialBalancePrintItem[] {
  const items: TrialBalancePrintItem[] = [];
  let previousType: AccountType | null = null;

  for (const row of rows) {
    if (row.account_type !== previousType) {
      items.push({
        kind: 'group',
        key: row.account_type,
        label: getTrialBalanceGroupLabel(row.account_type),
      });
      previousType = row.account_type;
    }

    items.push({ kind: 'row', row });
  }

  return items;
}

export function paginateTrialBalanceForPrint(
  rows: TrialBalanceRow[],
  firstPageCapacity = 20,
  otherPageCapacity = 19
): TrialBalancePrintPage[] {
  const items = buildTrialBalancePrintItems(rows);
  if (items.length === 0) {
    return [{ items: [], carryForward: ZERO_TOTALS, pageTotals: ZERO_TOTALS, carryToNext: ZERO_TOTALS }];
  }

  const rawPages: TrialBalancePrintItem[][] = [];
  let pageItems: TrialBalancePrintItem[] = [];
  let capacity = firstPageCapacity;

  for (const item of items) {
    const wouldOrphanGroup = item.kind === 'group' && pageItems.length >= capacity - 1;
    if (pageItems.length >= capacity || wouldOrphanGroup) {
      rawPages.push(pageItems);
      pageItems = [];
      capacity = otherPageCapacity;
    }
    pageItems.push(item);
  }
  rawPages.push(pageItems);

  const pages: TrialBalancePrintPage[] = [];
  let carryForward = ZERO_TOTALS;

  for (const items of rawPages) {
    let pageTotals: TrialBalanceNumericTotals = { ...ZERO_TOTALS };
    for (const it of items) {
      if (it.kind === 'row') {
        pageTotals = addTrialBalanceTotals(pageTotals, getTrialBalanceRowTotals(it.row));
      }
    }
    const carryToNext = addTrialBalanceTotals(carryForward, pageTotals);
    pages.push({ items, carryForward, pageTotals, carryToNext });
    carryForward = carryToNext;
  }

  return pages;
}

// buildTrialBalancePagesFromItemRanges — ساخت صفحات از محدوده‌های اندازه‌گیری‌شده‌ی items
export function buildTrialBalancePagesFromItemRanges(
  items: TrialBalancePrintItem[],
  ranges: { start: number; end: number }[],
): TrialBalancePrintPage[] {
  if (items.length === 0) {
    return [{ items: [], carryForward: ZERO_TOTALS, pageTotals: ZERO_TOTALS, carryToNext: ZERO_TOTALS }];
  }
  if (ranges.length === 0) {
    let pageTotals: TrialBalanceNumericTotals = { ...ZERO_TOTALS };
    for (const it of items) {
      if (it.kind === 'row') pageTotals = addTrialBalanceTotals(pageTotals, getTrialBalanceRowTotals(it.row));
    }
    return [{ items, carryForward: ZERO_TOTALS, pageTotals, carryToNext: pageTotals }];
  }
  const pages: TrialBalancePrintPage[] = [];
  let carryForward = ZERO_TOTALS;
  for (const r of ranges) {
    const pageItems = items.slice(r.start, r.end);
    if (pageItems.length === 0) continue;
    let pageTotals: TrialBalanceNumericTotals = { ...ZERO_TOTALS };
    for (const it of pageItems) {
      if (it.kind === 'row') pageTotals = addTrialBalanceTotals(pageTotals, getTrialBalanceRowTotals(it.row));
    }
    const carryToNext = addTrialBalanceTotals(carryForward, pageTotals);
    pages.push({ items: pageItems, carryForward, pageTotals, carryToNext });
    carryForward = carryToNext;
  }
  return pages;
}