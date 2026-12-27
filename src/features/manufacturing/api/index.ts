import { apiFetch } from '@/lib/api';
import type {
  BillOfMaterials, CreateBOMInput, UpdateBOMInput,
  ProductionOrder, ListResult,
  MaterialIssue, CreateIssueInput,
  ProductionReceipt, CreateReceiptInput,
  ProductionOrderCost, ManufacturingSettings, ExplodedBOM, ProductionVariance,
  MaterialAvailability, ProductionDashboard,
  MaterialReturn, ReturnableItem, CreateReturnInput, CostTrace, RemainingMaterial, LegacyConvertResult,
} from '../types';

// ── BOMs ─────────────────────────────────────────────────────────

export function listBOMsApi(
  accessToken: string,
  tenantId: string,
  query?: { product_id?: string; is_active?: boolean; search?: string; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.product_id) q.product_id = query.product_id;
  if (query?.is_active !== undefined) q.is_active = String(query.is_active);
  if (query?.search) q.search = query.search;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<BillOfMaterials>>('/manufacturing/boms', {
    accessToken, tenantId, query: q,
  });
}

export function getBOMApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<BillOfMaterials>(`/manufacturing/boms/${id}`, { accessToken, tenantId });
}

export function createBOMApi(accessToken: string, tenantId: string, input: CreateBOMInput) {
  return apiFetch<BillOfMaterials>('/manufacturing/boms', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function updateBOMApi(accessToken: string, tenantId: string, id: string, input: UpdateBOMInput) {
  return apiFetch<BillOfMaterials>(`/manufacturing/boms/${id}`, {
    accessToken, tenantId, method: 'PUT', body: input,
  });
}

export function deleteBOMApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/manufacturing/boms/${id}`, {
    accessToken, tenantId, method: 'DELETE',
  });
}

// ── Production Orders ─────────────────────────────────────────────

export function listOrdersApi(
  accessToken: string,
  tenantId: string,
  query?: { status?: string; product_id?: string; search?: string; page?: number; per_page?: number },
) {
  return apiFetch<ListResult<ProductionOrder>>('/manufacturing/orders', {
    accessToken, tenantId, query,
  });
}

export function getOrderApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<ProductionOrder>(`/manufacturing/orders/${id}`, { accessToken, tenantId });
}

export function createOrderApi(
  accessToken: string,
  tenantId: string,
  input: {
    order_no?: string;
    product_id: string;
    bom_id: string;
    planned_quantity: string;
    source_warehouse_id?: string;
    destination_warehouse_id?: string;
    cost_center_id?: string;
    planned_start_date?: string;
    planned_end_date?: string;
    fiscal_year_id?: string;
    cost_alloc_method?: string;
    scrap_method?: string;
    notes?: string;
  },
) {
  return apiFetch<ProductionOrder>('/manufacturing/orders', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function startOrderApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/orders/${id}/start`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function cancelOrderApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/orders/${id}/cancel`, {
    accessToken, tenantId, method: 'POST',
  });
}

// ── Material Issues ───────────────────────────────────────────────

export function listIssuesApi(
  accessToken: string,
  tenantId: string,
  query?: { status?: string; search?: string; page?: number; per_page?: number },
) {
  return apiFetch<ListResult<MaterialIssue>>('/manufacturing/issues', {
    accessToken, tenantId, query,
  });
}

export function listIssuesByOrderApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<MaterialIssue[]>(`/manufacturing/orders/${orderId}/issues`, { accessToken, tenantId });
}

export function getIssueApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<MaterialIssue>(`/manufacturing/issues/${id}`, { accessToken, tenantId });
}

export function createIssueApi(accessToken: string, tenantId: string, input: CreateIssueInput) {
  return apiFetch<MaterialIssue>('/manufacturing/issues', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function postIssueApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/issues/${id}/post`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function cancelIssueApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/issues/${id}/cancel`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function deleteIssueApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/manufacturing/issues/${id}`, {
    accessToken, tenantId, method: 'DELETE',
  });
}

// ── Production Receipts ───────────────────────────────────────────

export function listReceiptsApi(
  accessToken: string,
  tenantId: string,
  query?: { status?: string; search?: string; page?: number; per_page?: number },
) {
  return apiFetch<ListResult<ProductionReceipt>>('/manufacturing/receipts', {
    accessToken, tenantId, query,
  });
}

export function listReceiptsByOrderApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<ProductionReceipt[]>(`/manufacturing/orders/${orderId}/receipts`, { accessToken, tenantId });
}

export function getReceiptApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<ProductionReceipt>(`/manufacturing/receipts/${id}`, { accessToken, tenantId });
}

export function createReceiptApi(accessToken: string, tenantId: string, input: CreateReceiptInput) {
  return apiFetch<ProductionReceipt>('/manufacturing/receipts', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function postReceiptApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/receipts/${id}/post`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function postReceiptWithIssuesApi(accessToken: string, tenantId: string, id: string, issueIds: string[], costIds: string[]) {
  return apiFetch<{ status: string }>(`/manufacturing/receipts/${id}/post-with-issues`, {
    accessToken, tenantId, method: 'POST', body: { issue_ids: issueIds, cost_ids: costIds },
  });
}

export type ReceiptCostBreakdown = { receipt_id: string; material_cost: string; labor_cost: string; overhead_cost: string; total_cost: string; inventory_value: string; defective_quantity: string; defective_inventory_value: string; waste_cost: string; scrap_recovery_value: string; defect_loss: string; healthy_quantity: string; estimated_minutes: string; actual_minutes: string | null; materials: { variant_id: string; name: string; unit: string; suggested_quantity: string; actual_quantity: string; variance_quantity: string; actual_value: string }[]; unit_cost: string | null };
export function receiptCostBreakdownApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<ReceiptCostBreakdown>(`/manufacturing/receipts/${id}/cost-breakdown`, { accessToken, tenantId });
}

export function cancelReceiptApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/receipts/${id}/cancel`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function completeOrderApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/orders/${id}/complete`, {
    accessToken, tenantId, method: 'POST',
  });
}

// ── Reports ───────────────────────────────────────────────────────

import type {
  ProductionCostRow, WastageRow, MaterialConsumptionRow, InProgressRow,
} from '../types';

export function reportProductionCostApi(
  accessToken: string, tenantId: string, from?: string, to?: string,
) {
  const query: Record<string, string | undefined> = {};
  if (from) query.from = from;
  if (to) query.to = to;
  return apiFetch<ProductionCostRow[]>('/manufacturing/reports/production-cost', {
    accessToken, tenantId, query,
  });
}

export function reportWastageApi(
  accessToken: string, tenantId: string, from?: string, to?: string,
) {
  const query: Record<string, string | undefined> = {};
  if (from) query.from = from;
  if (to) query.to = to;
  return apiFetch<WastageRow[]>('/manufacturing/reports/wastage', {
    accessToken, tenantId, query,
  });
}

export function reportMaterialConsumptionApi(
  accessToken: string, tenantId: string, from?: string, to?: string,
) {
  const query: Record<string, string | undefined> = {};
  if (from) query.from = from;
  if (to) query.to = to;
  return apiFetch<MaterialConsumptionRow[]>('/manufacturing/reports/material-consumption', {
    accessToken, tenantId, query,
  });
}

export function reportInProgressApi(accessToken: string, tenantId: string) {
  return apiFetch<InProgressRow[]>('/manufacturing/reports/in-progress', {
    accessToken, tenantId,
  });
}

// ── Costing: سربار/دستمزد و تنظیمات ──────────────────────────────

export function listProductionCostsApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<ProductionOrderCost[]>(`/manufacturing/orders/${orderId}/costs`, { accessToken, tenantId });
}

export function addProductionCostApi(
  accessToken: string, tenantId: string, orderId: string,
  input: { receipt_id?: string; cost_date?: string; calculation_basis?: "amount" | "hours" | "units"; basis_quantity?: string; unit_rate?: string; work_label?: string; cost_type: string; description?: string; amount: string; operation_id?: string; source_account_id?: string; source_journal_line_id?: string; request_key?: string },
) {
  return apiFetch<ProductionOrderCost>(`/manufacturing/orders/${orderId}/costs`, {
    accessToken, tenantId, method: 'POST', body: { ...input, request_key: input.request_key ?? crypto.randomUUID() },
  });
}

export function deleteProductionCostApi(accessToken: string, tenantId: string, costId: string) {
  return apiFetch<{ success: boolean }>(`/manufacturing/costs/${costId}`, {
    accessToken, tenantId, method: 'DELETE',
  });
}

export function applyDefaultRatesApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<ProductionOrderCost[]>(`/manufacturing/orders/${orderId}/apply-default-rates`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function getManufacturingSettingsApi(accessToken: string, tenantId: string) {
  return apiFetch<ManufacturingSettings>('/manufacturing/settings', { accessToken, tenantId });
}

export function updateManufacturingSettingsApi(
  accessToken: string, tenantId: string,
  input: { default_overhead_percent: string; default_labor_per_unit: string; overhead_account_id?: string; labor_account_id?: string; auto_apply_defaults: boolean },
) {
  return apiFetch<ManufacturingSettings>('/manufacturing/settings', {
    accessToken, tenantId, method: 'PUT', body: input,
  });
}

export function explodeBOMApi(accessToken: string, tenantId: string, bomId: string, quantity: string) {
  return apiFetch<ExplodedBOM>(`/manufacturing/boms/${bomId}/explode`, {
    accessToken, tenantId, query: { quantity },
  });
}

export function checkAvailabilityApi(
  accessToken: string, tenantId: string, bomId: string, quantity: string, warehouseId?: string,
) {
  const query: Record<string, string> = { quantity };
  if (warehouseId) query.warehouse_id = warehouseId;
  return apiFetch<MaterialAvailability>(`/manufacturing/boms/${bomId}/availability`, {
    accessToken, tenantId, query,
  });
}

export function manufacturingDashboardApi(accessToken: string, tenantId: string) {
  return apiFetch<ProductionDashboard>('/manufacturing/dashboard', { accessToken, tenantId });
}

export function orderVarianceApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<ProductionVariance>(`/manufacturing/orders/${orderId}/variance`, { accessToken, tenantId });
}

// ── برگشت مواد از تولید و ردیابی بها ────────────────────────────
export function listReturnsApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<MaterialReturn[]>(`/manufacturing/orders/${orderId}/returns`, { accessToken, tenantId });
}
export function returnableApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<ReturnableItem[]>(`/manufacturing/orders/${orderId}/returnable`, { accessToken, tenantId });
}
export function costTraceApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<CostTrace>(`/manufacturing/orders/${orderId}/cost-trace`, { accessToken, tenantId });
}
export function createReturnApi(accessToken: string, tenantId: string, input: CreateReturnInput) {
  return apiFetch<{ id: string }>('/manufacturing/returns', { accessToken, tenantId, method: 'POST', body: input });
}
export function returnOpApi(accessToken: string, tenantId: string, id: string, op: 'post' | 'cancel') {
  return apiFetch<{ status: string }>(`/manufacturing/returns/${id}/${op}`, { accessToken, tenantId, method: 'POST' });
}
export function deleteReturnApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/manufacturing/returns/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

export function remainingMaterialsApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<RemainingMaterial[]>(`/manufacturing/orders/${orderId}/remaining-materials`, { accessToken, tenantId });
}
export function convertLegacyApi(accessToken: string, tenantId: string, orderId: string) {
  return apiFetch<LegacyConvertResult>(`/manufacturing/orders/${orderId}/legacy-convert`, { accessToken, tenantId, method: 'POST' });
}

export type OrderWorkflowAction = 'approve' | 'release' | 'start' | 'hold' | 'resume' | 'complete' | 'close' | 'cancel' | 'reopen';
export function orderWorkflowApi(accessToken: string, tenantId: string, id: string, action: OrderWorkflowAction, reason = '') {
  return apiFetch<{ status: string }>(`/manufacturing/orders/${id}/${action}`, { accessToken, tenantId, method: 'POST', body: { reason } });
}
export function orderHistoryApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<OrderHistoryEvent[]>(`/manufacturing/orders/${id}/history`, { accessToken, tenantId });
}
export type OrderHistoryEvent = { id: string; from_status: string; to_status: string; reason: string; user_id: string | null; created_at: string };
export function orderBOMApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ bom: BillOfMaterials; frozen: boolean; snapshot_origin: string }>(`/manufacturing/orders/${id}/bom`, { accessToken, tenantId });
}
export function publishBOMApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ published: boolean }>(`/manufacturing/boms/${id}/publish`, { accessToken, tenantId, method: 'POST' });
}
export function reviseBOMApi(accessToken: string, tenantId: string, id: string, code: string, version: string) {
  return apiFetch<{ id: string }>(`/manufacturing/boms/${id}/revisions`, { accessToken, tenantId, method: 'POST', body: { code, version } });
}
