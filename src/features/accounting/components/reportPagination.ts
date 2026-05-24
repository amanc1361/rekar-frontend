export type NumericTotals = Record<string, number>;

export type ReportPage<T> = {
  rows: T[];
  pageNumber: number;
  pageTotal: NumericTotals;
  previousTotal: NumericTotals;
  cumulativeTotal: NumericTotals;
};

function addTotals(a: NumericTotals, b: NumericTotals): NumericTotals {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const total: NumericTotals = {};
  keys.forEach((key) => {
    total[key] = (a[key] ?? 0) + (b[key] ?? 0);
  });
  return total;
}

// Browser print engines do not expose reliable page-break calculations to JS.
// Reports use this deterministic row chunking so carried-forward totals are stable.
export function paginateReportRows<T>(
  rows: T[],
  rowsPerPage: number,
  getRowTotals: (row: T) => NumericTotals
): ReportPage<T>[] {
  if (rows.length === 0) {
    return [];
  }

  const pages: ReportPage<T>[] = [];
  let previousTotal: NumericTotals = {};

  for (let index = 0; index < rows.length; index += rowsPerPage) {
    const pageRows = rows.slice(index, index + rowsPerPage);
    const pageTotal = pageRows.reduce(
      (sum, row) => addTotals(sum, getRowTotals(row)),
      {} as NumericTotals
    );
    const cumulativeTotal = addTotals(previousTotal, pageTotal);
    pages.push({
      rows: pageRows,
      pageNumber: pages.length + 1,
      pageTotal,
      previousTotal,
      cumulativeTotal,
    });
    previousTotal = cumulativeTotal;
  }

  return pages;
}
