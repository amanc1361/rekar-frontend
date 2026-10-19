'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import {
  listReturnsApi, returnableApi, costTraceApi, createReturnApi, returnOpApi, deleteReturnApi,
  remainingMaterialsApi, convertLegacyApi,
} from '../api';
import type { MaterialReturn, ReturnableItem, CreateReturnInput, CostTrace, RemainingMaterial, LegacyConvertResult } from '../types';
import type {
  BillOfMaterials, CreateBOMInput, UpdateBOMInput, ProductionOrder, ListResult,
  MaterialIssue, CreateIssueInput, ProductionReceipt, CreateReceiptInput,
  ProductionOrderCost, ManufacturingSettings, ExplodedBOM, ProductionVariance,
  MaterialAvailability, ProductionDashboard,
} from '../types';
import {
  listBOMsApi, getBOMApi, createBOMApi, updateBOMApi, deleteBOMApi,
  listOrdersApi, getOrderApi, createOrderApi, startOrderApi, cancelOrderApi,
  listIssuesByOrderApi, listIssuesApi, getIssueApi, createIssueApi,
  postIssueApi, cancelIssueApi, deleteIssueApi,
  listReceiptsByOrderApi, listReceiptsApi, getReceiptApi, createReceiptApi,
  postReceiptApi, cancelReceiptApi,
  completeOrderApi,
  listProductionCostsApi, addProductionCostApi, deleteProductionCostApi,
  applyDefaultRatesApi, getManufacturingSettingsApi, updateManufacturingSettingsApi,
  explodeBOMApi, orderVarianceApi,
  checkAvailabilityApi, manufacturingDashboardApi,
} from '../api';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function withAuth<T>(fn: (token: string) => Promise<T>): Promise<R<T>> {
  const token = await getAccessToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await fn(token) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── BOMs ─────────────────────────────────────────────────────────

export async function listBOMsAction(
  tenantId: string,
  query?: { product_id?: string; is_active?: boolean; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<BillOfMaterials>>> {
  return withAuth((t) => listBOMsApi(t, tenantId, query));
}

export async function getBOMAction(tenantId: string, id: string): Promise<R<BillOfMaterials>> {
  return withAuth((t) => getBOMApi(t, tenantId, id));
}

export async function createBOMAction(tenantId: string, input: CreateBOMInput): Promise<R<BillOfMaterials>> {
  return withAuth((t) => createBOMApi(t, tenantId, input));
}

export async function updateBOMAction(tenantId: string, id: string, input: UpdateBOMInput): Promise<R<BillOfMaterials>> {
  return withAuth((t) => updateBOMApi(t, tenantId, id, input));
}

export async function deleteBOMAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteBOMApi(t, tenantId, id));
}

// ── Production Orders ─────────────────────────────────────────────

export async function listOrdersAction(
  tenantId: string,
  query?: { status?: string; product_id?: string; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<ProductionOrder>>> {
  return withAuth((t) => listOrdersApi(t, tenantId, query));
}

export async function getOrderAction(tenantId: string, id: string): Promise<R<ProductionOrder>> {
  return withAuth((t) => getOrderApi(t, tenantId, id));
}

export async function createOrderAction(
  tenantId: string,
  input: {
    order_no?: string;
    product_id: string;
    bom_id: string;
    planned_quantity: string;
    source_warehouse_id?: string;
    destination_warehouse_id?: string; cost_center_id?: string;
    planned_start_date?: string;
    planned_end_date?: string;
    fiscal_year_id?: string;
    cost_alloc_method?: string;
    scrap_method?: string;
    notes?: string;
  },
): Promise<R<ProductionOrder>> {
  return withAuth((t) => createOrderApi(t, tenantId, input));
}

export async function startOrderAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => startOrderApi(t, tenantId, id));
}

export async function cancelOrderAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => cancelOrderApi(t, tenantId, id));
}

export async function completeOrderAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => completeOrderApi(t, tenantId, id));
}

// ── Material Issues ───────────────────────────────────────────────

export async function listIssuesAction(
  tenantId: string,
  query?: { status?: string; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<MaterialIssue>>> {
  return withAuth((t) => listIssuesApi(t, tenantId, query));
}

export async function listIssuesByOrderAction(tenantId: string, orderId: string): Promise<R<MaterialIssue[]>> {
  return withAuth((t) => listIssuesByOrderApi(t, tenantId, orderId));
}

export async function getIssueAction(tenantId: string, id: string): Promise<R<MaterialIssue>> {
  return withAuth((t) => getIssueApi(t, tenantId, id));
}

export async function createIssueAction(tenantId: string, input: CreateIssueInput): Promise<R<MaterialIssue>> {
  return withAuth((t) => createIssueApi(t, tenantId, input));
}

export async function postIssueAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => postIssueApi(t, tenantId, id));
}

export async function cancelIssueAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => cancelIssueApi(t, tenantId, id));
}

export async function deleteIssueAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteIssueApi(t, tenantId, id));
}

// ── Production Receipts ───────────────────────────────────────────

export async function listReceiptsAction(
  tenantId: string,
  query?: { status?: string; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<ProductionReceipt>>> {
  return withAuth((t) => listReceiptsApi(t, tenantId, query));
}

export async function listReceiptsByOrderAction(tenantId: string, orderId: string): Promise<R<ProductionReceipt[]>> {
  return withAuth((t) => listReceiptsByOrderApi(t, tenantId, orderId));
}

export async function getReceiptAction(tenantId: string, id: string): Promise<R<ProductionReceipt>> {
  return withAuth((t) => getReceiptApi(t, tenantId, id));
}

export async function createReceiptAction(tenantId: string, input: CreateReceiptInput): Promise<R<ProductionReceipt>> {
  return withAuth((t) => createReceiptApi(t, tenantId, input));
}

export async function postReceiptAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => postReceiptApi(t, tenantId, id));
}

export async function cancelReceiptAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => cancelReceiptApi(t, tenantId, id));
}

// ── Reports ───────────────────────────────────────────────────────

import type {
  ProductionCostRow, WastageRow, MaterialConsumptionRow, InProgressRow,
} from '../types';
import {
  reportProductionCostApi, reportWastageApi,
  reportMaterialConsumptionApi, reportInProgressApi,
} from '../api';

export async function reportProductionCostAction(
  tenantId: string, from?: string, to?: string,
): Promise<R<ProductionCostRow[]>> {
  return withAuth((t) => reportProductionCostApi(t, tenantId, from, to));
}

export async function reportWastageAction(
  tenantId: string, from?: string, to?: string,
): Promise<R<WastageRow[]>> {
  return withAuth((t) => reportWastageApi(t, tenantId, from, to));
}

export async function reportMaterialConsumptionAction(
  tenantId: string, from?: string, to?: string,
): Promise<R<MaterialConsumptionRow[]>> {
  return withAuth((t) => reportMaterialConsumptionApi(t, tenantId, from, to));
}

export async function reportInProgressAction(
  tenantId: string,
): Promise<R<InProgressRow[]>> {
  return withAuth((t) => reportInProgressApi(t, tenantId));
}

// ── Costing: سربار/دستمزد و تنظیمات ──────────────────────────────

export async function listProductionCostsAction(tenantId: string, orderId: string): Promise<R<ProductionOrderCost[]>> {
  return withAuth((t) => listProductionCostsApi(t, tenantId, orderId));
}

export async function addProductionCostAction(
  tenantId: string, orderId: string,
  input: { cost_type: string; description?: string; amount: string; source_account_id?: string },
): Promise<R<ProductionOrderCost>> {
  return withAuth((t) => addProductionCostApi(t, tenantId, orderId, input));
}

export async function deleteProductionCostAction(tenantId: string, costId: string): Promise<R<{ success: boolean }>> {
  return withAuth((t) => deleteProductionCostApi(t, tenantId, costId));
}

export async function applyDefaultRatesAction(tenantId: string, orderId: string): Promise<R<ProductionOrderCost[]>> {
  return withAuth((t) => applyDefaultRatesApi(t, tenantId, orderId));
}

export async function getManufacturingSettingsAction(tenantId: string): Promise<R<ManufacturingSettings>> {
  return withAuth((t) => getManufacturingSettingsApi(t, tenantId));
}

export async function updateManufacturingSettingsAction(
  tenantId: string,
  input: { default_overhead_percent: string; default_labor_per_unit: string; overhead_account_id?: string; labor_account_id?: string; auto_apply_defaults: boolean },
): Promise<R<ManufacturingSettings>> {
  return withAuth((t) => updateManufacturingSettingsApi(t, tenantId, input));
}

// ── BOM چندسطحی (explode) ────────────────────────────────────────

export async function explodeBOMAction(tenantId: string, bomId: string, quantity: string): Promise<R<ExplodedBOM>> {
  return withAuth((t) => explodeBOMApi(t, tenantId, bomId, quantity));
}

export async function checkAvailabilityAction(
  tenantId: string, bomId: string, quantity: string, warehouseId?: string,
): Promise<R<MaterialAvailability>> {
  return withAuth((t) => checkAvailabilityApi(t, tenantId, bomId, quantity, warehouseId));
}

export async function manufacturingDashboardAction(tenantId: string): Promise<R<ProductionDashboard>> {
  return withAuth((t) => manufacturingDashboardApi(t, tenantId));
}

// ── تحلیل انحراف ──────────────────────────────────────────────────

export async function orderVarianceAction(tenantId: string, orderId: string): Promise<R<ProductionVariance>> {
  return withAuth((t) => orderVarianceApi(t, tenantId, orderId));
}

// ── برگشت مواد از تولید و ردیابی بها ────────────────────────────
export async function listReturnsAction(tenantId: string, orderId: string): Promise<R<MaterialReturn[]>> {
  return withAuth((t) => listReturnsApi(t, tenantId, orderId));
}
export async function returnableAction(tenantId: string, orderId: string): Promise<R<ReturnableItem[]>> {
  return withAuth((t) => returnableApi(t, tenantId, orderId));
}
export async function costTraceAction(tenantId: string, orderId: string): Promise<R<CostTrace>> {
  return withAuth((t) => costTraceApi(t, tenantId, orderId));
}
export async function createReturnAction(tenantId: string, input: CreateReturnInput): Promise<R<{ id: string }>> {
  return withAuth((t) => createReturnApi(t, tenantId, input));
}
export async function returnOpAction(tenantId: string, id: string, op: 'post' | 'cancel'): Promise<R<{ status: string }>> {
  return withAuth((t) => returnOpApi(t, tenantId, id, op));
}
export async function deleteReturnAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => deleteReturnApi(t, tenantId, id));
}

export async function remainingMaterialsAction(tenantId: string, orderId: string): Promise<R<RemainingMaterial[]>> {
  return withAuth((t) => remainingMaterialsApi(t, tenantId, orderId));
}
export async function convertLegacyAction(tenantId: string, orderId: string): Promise<R<LegacyConvertResult>> {
  return withAuth((t) => convertLegacyApi(t, tenantId, orderId));
}
