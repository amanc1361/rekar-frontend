'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { StockBalance, StockMovement, ReorderSuggestion } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listStockAction(tenantId: string, warehouseId?: string): Promise<ActionResult<StockBalance[]>> {
  try {
    const data = await apiAuthed<StockBalance[]>('/inventory/stock', {
      tenantId, query: { warehouse_id: warehouseId },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function productStockAction(tenantId: string, productId: string): Promise<ActionResult<Array<{
  product_id: string; warehouse_id: string;
  quantity: string; avg_cost: string; total_value: string;
}>>> {
  try {
    const data = await apiAuthed<Array<{
      product_id: string; warehouse_id: string;
      quantity: string; avg_cost: string; total_value: string;
    }>>(`/inventory/stock/products/${productId}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function lastPurchasePriceAction(
  tenantId: string, productId: string,
): Promise<ActionResult<{ found: boolean; unit_cost: string; date: string | null }>> {
  try {
    const data = await apiAuthed<{ found: boolean; unit_cost: string; date: string | null }>(
      `/inventory/products/${productId}/last-purchase-price`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export type GoodsMovementRow = {
  variant_id: string; product_code: string; product_name: string; variant_label?: string; base_unit: string;
  // مبالغ فقط برای کاربر با مجوز حسابداری؛ برای بقیه در پاسخ سرور نیست
  opening_qty: string; opening_value?: string;
  in_qty: string; in_value?: string;
  out_qty: string; out_value?: string;
  closing_qty: string; closing_value?: string;
};

export async function goodsMovementAction(
  tenantId: string,
  /** warehouse_ids و product_ids: فهرست با کاما؛ category_id: با زیرشاخه‌ها */
  opts: { warehouse_id?: string; warehouse_ids?: string; category_id?: string; from_date?: string; to_date?: string; product_ids?: string } = {}
): Promise<ActionResult<GoodsMovementRow[]>> {
  try {
    const data = await apiAuthed<GoodsMovementRow[]>('/inventory/reports/goods-movement', {
      tenantId, query: opts,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** KardexResult — حرکات کالا به‌همراه مانده‌ی ابتدای دوره */
export type KardexResult = {
  opening_qty: string;
  opening_value?: string;
  movements: StockMovement[];
};

export async function kardexAction(
  tenantId: string, productId: string,
  opts: { warehouse_id?: string; from_date?: string; to_date?: string } = {}
): Promise<ActionResult<KardexResult>> {
  try {
    const data = await apiAuthed<KardexResult>(`/inventory/reports/kardex/${productId}`, {
      tenantId, query: opts,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function lowStockAction(tenantId: string): Promise<ActionResult<StockBalance[]>> {
  try {
    const data = await apiAuthed<StockBalance[]>('/inventory/reports/low-stock', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export type InventoryValuationRow = {
  warehouse_id: string;
  warehouse_name: string;
  item_count: number;
  total_quantity: string;
  total_value: string;
};

export async function valuationAction(tenantId: string): Promise<ActionResult<InventoryValuationRow[]>> {
  try {
    const data = await apiAuthed<InventoryValuationRow[]>('/inventory/reports/valuation', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/**
 * reorderSuggestionsAction — «چه چیزی و چقدر سفارش بدهم؟»
 * بر اساس سرعت فروش واقعی، نه فقط نقطه‌ی سفارش.
 */
export async function reorderSuggestionsAction(
  tenantId: string,
  opts: { warehouse_id?: string; lookback_days?: number; coverage_days?: number } = {},
): Promise<ActionResult<ReorderSuggestion[]>> {
  try {
    const data = await apiAuthed<ReorderSuggestion[]>('/inventory/reports/reorder-suggestions', {
      tenantId,
      query: {
        warehouse_id: opts.warehouse_id,
        lookback_days: opts.lookback_days ? String(opts.lookback_days) : undefined,
        coverage_days: opts.coverage_days ? String(opts.coverage_days) : undefined,
      },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── کارت حسابداری موجودی کالا (فقط با مجوز حسابداری) ─────────────────

export type AccountingKardexLine = {
  date: string; movement_type: string; document_id: string; warehouse_id: string;
  in_qty: string; out_qty: string; unit_cost: string; in_value: string; out_value: string;
  balance_qty: string; balance_value: string;
};

export type AccountingKardexGroup = {
  product_id: string; product_code: string; product_name: string; base_unit: string;
  opening_qty: string; opening_value: string; in_qty: string; in_value: string;
  out_qty: string; out_value: string; closing_qty: string; closing_value: string;
  lines: AccountingKardexLine[];
};

export async function accountingKardexAction(
  tenantId: string,
  opts: { warehouse_ids?: string; category_id?: string; product_ids?: string; from_date?: string; to_date?: string } = {},
): Promise<ActionResult<AccountingKardexGroup[]>> {
  try {
    const data = await apiAuthed<AccountingKardexGroup[]>('/inventory/reports/accounting-kardex', { tenantId, query: opts });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
