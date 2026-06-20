import type { PnLItem, PnLReport } from '@/types/api';

export type ProfitLossRowKind = 'section' | 'account' | 'subtotal' | 'total';

export type ProfitLossPrintRow = {
  kind: ProfitLossRowKind;
  key: string;
  label: string;
  value: number | null;
  depth: number;
  tone?: 'success' | 'danger';
  carryValue: number;
};

export type ProfitLossPrintPage = {
  rows: ProfitLossPrintRow[];
  /** مانده تجمعی صفحه‌های قبل (سود/زیان جزئی) */
  carryForward: number;
  /** جمع همین صفحه (فقط سطرهای account این صفحه) */
  pageContribution: number;
  /** نقل به صفحه بعد (carryForward + pageContribution) */
  carryToNext: number;
};

function toNumber(value: string | number | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function visibleItem(item: PnLItem): boolean {
  return toNumber(item.amount) !== 0 || item.children.some(visibleItem);
}

function flattenItems(
  items: PnLItem[],
  carrySign: 1 | -1,
  depth = 0
): ProfitLossPrintRow[] {
  return items.flatMap((item) => {
    if (!visibleItem(item)) return [];

    const value = toNumber(item.amount);
    const hasChildren = item.children.some(visibleItem);
    const row: ProfitLossPrintRow = {
      kind: 'account',
      key: `account-${item.account_code}-${depth}`,
      label: item.account_name,
      value,
      depth,
      carryValue: hasChildren ? 0 : value * carrySign,
    };

    return [
      row,
      ...flattenItems(item.children, carrySign, depth + 1),
    ];
  });
}

function sectionRow(key: string, label: string): ProfitLossPrintRow {
  return {
    kind: 'section',
    key,
    label,
    value: null,
    depth: 0,
    carryValue: 0,
  };
}

function subtotalRow(key: string, label: string, value: string | number): ProfitLossPrintRow {
  return {
    kind: 'subtotal',
    key,
    label,
    value: toNumber(value),
    depth: 0,
    carryValue: 0,
  };
}

function totalRow(
  key: string,
  label: string,
  value: string | number,
  tone?: 'success' | 'danger'
): ProfitLossPrintRow {
  return {
    kind: 'total',
    key,
    label,
    value: toNumber(value),
    depth: 0,
    tone,
    carryValue: 0,
  };
}

export function buildProfitLossPrintRows(report: PnLReport): ProfitLossPrintRow[] {
  const revenueRows = flattenItems(report.revenues, 1);
  const expenseRows = flattenItems(report.expenses, -1);
  const netIncome = toNumber(report.net_income);
  const rows: ProfitLossPrintRow[] = [];

  if (revenueRows.length > 0) {
    rows.push(sectionRow('revenues-section', 'درآمدها'));
    rows.push(...revenueRows);
    rows.push(subtotalRow('revenues-total', 'جمع درآمدها', report.total_revenue));
  }

  if (expenseRows.length > 0) {
    rows.push(sectionRow('expenses-section', 'هزینه‌ها'));
    rows.push(...expenseRows);
    rows.push(subtotalRow('expenses-total', 'جمع هزینه‌ها', report.total_expense));
  }

  rows.push(totalRow(
    'net-income',
    netIncome >= 0 ? 'سود خالص دوره' : 'زیان خالص دوره',
    Math.abs(netIncome),
    netIncome >= 0 ? 'success' : 'danger'
  ));

  return rows;
}

function sumCarryRows(rows: ProfitLossPrintRow[]): number {
  return rows.reduce((total, row) => total + row.carryValue, 0);
}

export function paginateProfitLossForPrint(
  report: PnLReport,
  firstPageCapacity = 22,
  otherPageCapacity = 21
): ProfitLossPrintPage[] {
  const rows = buildProfitLossPrintRows(report);
  if (rows.length === 0) {
    return [{ rows: [], carryForward: 0, pageContribution: 0, carryToNext: 0 }];
  }

  // اول صفحه‌بندی خام
  const rawPages: ProfitLossPrintRow[][] = [];
  let pageRows: ProfitLossPrintRow[] = [];
  let capacity = firstPageCapacity;

  for (const row of rows) {
    const wouldOrphanSection = row.kind === 'section' && pageRows.length >= capacity - 1;
    if (pageRows.length >= capacity || wouldOrphanSection) {
      rawPages.push(pageRows);
      pageRows = [];
      capacity = otherPageCapacity;
    }
    pageRows.push(row);
  }
  rawPages.push(pageRows);

  // محاسبه totalها
  const pages: ProfitLossPrintPage[] = [];
  let carryForward = 0;
  for (const rows of rawPages) {
    const pageContribution = sumCarryRows(rows);
    const carryToNext = carryForward + pageContribution;
    pages.push({ rows, carryForward, pageContribution, carryToNext });
    carryForward = carryToNext;
  }
  return pages;
}
