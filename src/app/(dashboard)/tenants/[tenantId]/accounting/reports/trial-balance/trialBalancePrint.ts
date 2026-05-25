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
  carryForward: TrialBalanceNumericTotals;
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
  if (items.length === 0) return [{ items: [], carryForward: ZERO_TOTALS }];

  const pages: TrialBalancePrintPage[] = [];
  let pageItems: TrialBalancePrintItem[] = [];
  let carryForward = ZERO_TOTALS;
  let runningTotals = ZERO_TOTALS;
  let capacity = firstPageCapacity;

  for (const item of items) {
    const wouldOrphanGroup = item.kind === 'group' && pageItems.length >= capacity - 1;
    if (pageItems.length >= capacity || wouldOrphanGroup) {
      pages.push({ items: pageItems, carryForward });
      carryForward = runningTotals;
      pageItems = [];
      capacity = otherPageCapacity;
    }

    pageItems.push(item);

    if (item.kind === 'row') {
      runningTotals = addTrialBalanceTotals(runningTotals, getTrialBalanceRowTotals(item.row));
    }
  }

  pages.push({ items: pageItems, carryForward });
  return pages;
}
