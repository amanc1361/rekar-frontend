/**
 * xlsxUrls — آدرس خروجی Excel گزارش‌های انبار، فروش و تولید.
 *
 * همه‌ی endpointها پارامتر `format=xlsx` می‌گیرند و فایل را مستقیم برمی‌گردانند،
 * پس کافی است آدرس را در تب جدید باز کنیم (مثل گزارش‌های حسابداری).
 *
 * برچسب‌های فارسی (نام انبار، بازه‌ی جلالی) از کلاینت فرستاده می‌شوند، چون
 * تبدیل تاریخ جلالی سمت سرور انجام نمی‌شود.
 */

const API = '/api/v1';

function qs(params: Record<string, string | number | undefined | null>): string {
  const p = new URLSearchParams({ format: 'xlsx' });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  }
  return p.toString();
}

type PeriodOpts = {
  warehouseId?: string;
  fromDate?: string;
  toDate?: string;
  warehouseName?: string;
  periodLabel?: string;
};

// ── انبار ─────────────────────────────────────────────────────────

export function kardexXlsxUrl(productId: string, o: PeriodOpts = {}): string {
  return `${API}/inventory/reports/kardex/${productId}?${qs({
    warehouse_id: o.warehouseId, from_date: o.fromDate, to_date: o.toDate,
    warehouse_name: o.warehouseName, period_label: o.periodLabel,
  })}`;
}

export function lowStockXlsxUrl(warehouseName?: string): string {
  return `${API}/inventory/reports/low-stock?${qs({ warehouse_name: warehouseName })}`;
}

export function valuationXlsxUrl(): string {
  return `${API}/inventory/reports/valuation?${qs({})}`;
}

export function goodsMovementXlsxUrl(o: PeriodOpts = {}): string {
  return `${API}/inventory/reports/goods-movement?${qs({
    warehouse_id: o.warehouseId, from_date: o.fromDate, to_date: o.toDate,
    warehouse_name: o.warehouseName, period_label: o.periodLabel,
  })}`;
}

// ── فروش ──────────────────────────────────────────────────────────

export function salesByPeriodXlsxUrl(o: { fromDate?: string; toDate?: string; groupBy?: string; periodLabel?: string } = {}): string {
  return `${API}/sales/reports/by-period?${qs({
    from_date: o.fromDate, to_date: o.toDate, group_by: o.groupBy, period_label: o.periodLabel,
  })}`;
}

export function topCustomersXlsxUrl(o: { fromDate?: string; toDate?: string; limit?: number; periodLabel?: string } = {}): string {
  return `${API}/sales/reports/top-customers?${qs({
    from_date: o.fromDate, to_date: o.toDate, limit: o.limit, period_label: o.periodLabel,
  })}`;
}

export function topProductsXlsxUrl(o: { fromDate?: string; toDate?: string; limit?: number; periodLabel?: string } = {}): string {
  return `${API}/sales/reports/top-products?${qs({
    from_date: o.fromDate, to_date: o.toDate, limit: o.limit, period_label: o.periodLabel,
  })}`;
}

export function receivablesAgingXlsxUrl(asOfLabel?: string): string {
  return `${API}/sales/reports/aging?${qs({ as_of_label: asOfLabel })}`;
}

// ── تولید ─────────────────────────────────────────────────────────

type MfgOpts = { from?: string; to?: string; periodLabel?: string };

export function productionCostXlsxUrl(o: MfgOpts = {}): string {
  return `${API}/manufacturing/reports/production-cost?${qs({ from: o.from, to: o.to, period_label: o.periodLabel })}`;
}

export function wastageXlsxUrl(o: MfgOpts = {}): string {
  return `${API}/manufacturing/reports/wastage?${qs({ from: o.from, to: o.to, period_label: o.periodLabel })}`;
}

export function materialConsumptionXlsxUrl(o: MfgOpts = {}): string {
  return `${API}/manufacturing/reports/material-consumption?${qs({ from: o.from, to: o.to, period_label: o.periodLabel })}`;
}

export function inProgressXlsxUrl(): string {
  return `${API}/manufacturing/reports/in-progress?${qs({})}`;
}

export function reorderSuggestionsXlsxUrl(o: {
  warehouseId?: string; lookbackDays?: number; coverageDays?: number;
} = {}): string {
  return `${API}/inventory/reports/reorder-suggestions?${qs({
    warehouse_id: o.warehouseId,
    lookback_days: o.lookbackDays,
    coverage_days: o.coverageDays,
  })}`;
}
