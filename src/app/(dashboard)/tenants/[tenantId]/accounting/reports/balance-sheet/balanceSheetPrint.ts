import type { BSItem, BalanceSheetReport } from '@/types/api';

export type BalanceSheetSide = 'asset' | 'liabilityEquity';

export type BalanceSheetPrintRow = {
  kind: 'section' | 'account' | 'subtotal' | 'total' | 'spacer';
  key: string;
  label: string;
  value: number | null;
  depth: number;
  side: BalanceSheetSide;
  tone?: 'success' | 'danger';
};

export type BalanceSheetCarryForward = {
  assets: number;
  liabilityEquity: number;
};

export type BalanceSheetPrintPage = {
  assetRows: BalanceSheetPrintRow[];
  liabilityEquityRows: BalanceSheetPrintRow[];
  /** نقل از صفحه قبل (تجمعی تا انتهای صفحه قبل) */
  carryForward: BalanceSheetCarryForward;
  /** جمع همین صفحه (فقط سطرهای این صفحه) */
  pageTotals: BalanceSheetCarryForward;
  /** نقل به صفحه بعد (تجمعی تا پایان این صفحه) */
  carryToNext: BalanceSheetCarryForward;
};

const ZERO_CARRY: BalanceSheetCarryForward = {
  assets: 0,
  liabilityEquity: 0,
};

function toNumber(value: string | number | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function rowValueForCarry(row: BalanceSheetPrintRow): number {
  return row.kind === 'account' && row.value !== null ? row.value : 0;
}

function visibleItem(item: BSItem): boolean {
  return toNumber(item.balance) !== 0 || item.children.some(visibleItem);
}

function flattenItems(
  items: BSItem[],
  side: BalanceSheetSide,
  depth = 0
): BalanceSheetPrintRow[] {
  return items.flatMap((item) => {
    if (!visibleItem(item)) return [];

    const hasChildren = item.children.some(visibleItem);
    const row: BalanceSheetPrintRow = {
      kind: hasChildren ? 'section' : 'account',
      key: `${side}-${item.account_code}-${depth}`,
      label: item.account_name,
      value: hasChildren ? null : toNumber(item.balance),
      depth,
      side,
    };

    return [
      row,
      ...flattenItems(item.children, side, depth + 1),
    ];
  });
}

function addSubtotal(
  rows: BalanceSheetPrintRow[],
  side: BalanceSheetSide,
  key: string,
  label: string,
  value: string | number
): BalanceSheetPrintRow[] {
  return [
    ...rows,
    {
      kind: 'subtotal',
      key,
      label,
      value: toNumber(value),
      depth: 0,
      side,
    },
  ];
}

function addTotal(
  rows: BalanceSheetPrintRow[],
  side: BalanceSheetSide,
  key: string,
  label: string,
  value: string | number
): BalanceSheetPrintRow[] {
  return [
    ...rows,
    {
      kind: 'total',
      key,
      label,
      value: toNumber(value),
      depth: 0,
      side,
    },
  ];
}

function createSpacerRows(
  count: number,
  side: BalanceSheetSide,
  keyPrefix: string
): BalanceSheetPrintRow[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => ({
    kind: 'spacer',
    key: `${keyPrefix}-spacer-${index}`,
    label: '',
    value: null,
    depth: 0,
    side,
  }));
}

function alignRowsBeforeFinalTotal(
  assetRows: BalanceSheetPrintRow[],
  liabilityEquityRows: BalanceSheetPrintRow[]
): {
  assetRows: BalanceSheetPrintRow[];
  liabilityEquityRows: BalanceSheetPrintRow[];
} {
  const assetTotal = assetRows.at(-1);
  const liabilityEquityTotal = liabilityEquityRows.at(-1);

  if (!assetTotal || !liabilityEquityTotal) {
    return { assetRows, liabilityEquityRows };
  }

  const assetBodyRows = assetRows.slice(0, -1);
  const liabilityEquityBodyRows = liabilityEquityRows.slice(0, -1);

  return {
    assetRows: [
      ...assetBodyRows,
      ...createSpacerRows(
        liabilityEquityBodyRows.length - assetBodyRows.length,
        'asset',
        'asset-total-align'
      ),
      assetTotal,
    ],
    liabilityEquityRows: [
      ...liabilityEquityBodyRows,
      ...createSpacerRows(
        assetBodyRows.length - liabilityEquityBodyRows.length,
        'liabilityEquity',
        'liability-equity-total-align'
      ),
      liabilityEquityTotal,
    ],
  };
}

export function getBalanceSheetLiabilityEquityTotal(report: BalanceSheetReport): number {
  return toNumber(report.total_liabilities)
    + toNumber(report.total_equity)
    + toNumber(report.net_income_of_period);
}

export function buildBalanceSheetPrintRows(report: BalanceSheetReport): {
  assetRows: BalanceSheetPrintRow[];
  liabilityEquityRows: BalanceSheetPrintRow[];
} {
  const assetAccounts = flattenItems(report.assets, 'asset');
  const liabilityAccounts = flattenItems(report.liabilities, 'liabilityEquity');
  const equityAccounts = flattenItems(report.equity, 'liabilityEquity');
  const netIncome = toNumber(report.net_income_of_period);

  const assetRows = addTotal(
    assetAccounts,
    'asset',
    'asset-total',
    'جمع کل دارایی‌ها',
    report.total_assets
  );

  const liabilityRows = addSubtotal(
    liabilityAccounts,
    'liabilityEquity',
    'liability-subtotal',
    'جمع بدهی‌ها',
    report.total_liabilities
  );

  const equityRows: BalanceSheetPrintRow[] = [
    ...equityAccounts,
    ...(netIncome !== 0
      ? [{
        kind: 'account' as const,
        key: 'net-income-of-period',
        label: 'سود (زیان) دوره جاری',
        value: netIncome,
        depth: 0,
        side: 'liabilityEquity' as const,
        tone: netIncome > 0 ? 'success' as const : 'danger' as const,
      }]
      : []),
  ];

  const liabilityEquityRows = addTotal(
    addSubtotal(
      [...liabilityRows, ...equityRows],
      'liabilityEquity',
      'equity-subtotal',
      'جمع حقوق صاحبان سهام',
      toNumber(report.total_equity) + netIncome
    ),
    'liabilityEquity',
    'liability-equity-total',
    'جمع کل بدهی‌ها و حقوق صاحبان سهام',
    getBalanceSheetLiabilityEquityTotal(report)
  );

  return alignRowsBeforeFinalTotal(assetRows, liabilityEquityRows);
}

function sumRows(rows: BalanceSheetPrintRow[]): number {
  return rows.reduce((total, row) => total + rowValueForCarry(row), 0);
}

export function paginateBalanceSheetForPrint(
  report: BalanceSheetReport,
  firstPageCapacity = 20,
  otherPageCapacity = 19
): BalanceSheetPrintPage[] {
  const { assetRows, liabilityEquityRows } = buildBalanceSheetPrintRows(report);
  const pages: BalanceSheetPrintPage[] = [];
  let assetCursor = 0;
  let liabilityEquityCursor = 0;
  let carryForward = ZERO_CARRY;
  let pageIndex = 0;

  do {
    const capacity = pageIndex === 0 ? firstPageCapacity : otherPageCapacity;
    const pageAssetRows = assetRows.slice(assetCursor, assetCursor + capacity);
    const pageLiabilityEquityRows = liabilityEquityRows.slice(
      liabilityEquityCursor,
      liabilityEquityCursor + capacity
    );

    const pageTotals: BalanceSheetCarryForward = {
      assets: sumRows(pageAssetRows),
      liabilityEquity: sumRows(pageLiabilityEquityRows),
    };

    const carryToNext: BalanceSheetCarryForward = {
      assets: carryForward.assets + pageTotals.assets,
      liabilityEquity: carryForward.liabilityEquity + pageTotals.liabilityEquity,
    };

    pages.push({
      assetRows: pageAssetRows,
      liabilityEquityRows: pageLiabilityEquityRows,
      carryForward,
      pageTotals,
      carryToNext,
    });

    carryForward = carryToNext;

    assetCursor += capacity;
    liabilityEquityCursor += capacity;
    pageIndex += 1;
  } while (assetCursor < assetRows.length || liabilityEquityCursor < liabilityEquityRows.length);

  return pages;
}
