'use server';
import * as subcontractsApi from '../api/subcontracts';
import * as advancedCostsApi from '../api/advanced-costs';
import * as demandApi from '../api/demands';
import * as outputsApi from '../api/outputs';
import * as standardApi from '../api/standard';
import * as qualityApi from '../api/quality';
import { receiptCostBreakdownApi, type ReceiptCostBreakdown } from '../api';
import type { QualityTemplate, QualityInput } from '../types/quality';

import * as routingApi from '../api/routing';
import type { OperationInput, ProductionRouting, ProductionResource, WorkCenter } from '../types/routing';
import { orderWorkflowApi, orderHistoryApi, orderBOMApi, publishBOMApi, reviseBOMApi } from '../api';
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
  postReceiptApi, postReceiptWithIssuesApi, cancelReceiptApi,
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

export async function postReceiptWithIssuesAction(tenantId: string, id: string, issueIds: string[], costIds: string[]): Promise<R<{ status: string }>> {
  return withAuth((t) => postReceiptWithIssuesApi(t, tenantId, id, issueIds, costIds));
}

export async function receiptCostBreakdownAction(tenantId: string, id: string): Promise<R<ReceiptCostBreakdown>> {
  return withAuth((t) => receiptCostBreakdownApi(t, tenantId, id));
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
  input: { receipt_id?: string; cost_date?: string; calculation_basis?: "amount" | "hours" | "units"; basis_quantity?: string; unit_rate?: string; work_label?: string; cost_type: string; description?: string; amount: string; operation_id?: string; source_account_id?: string; source_journal_line_id?: string; request_key?: string },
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

export async function orderWorkflowAction(tenantId: string, id: string, action: import('../api').OrderWorkflowAction, reason = '') {
  return withAuth((t) => orderWorkflowApi(t, tenantId, id, action, reason));
}
export async function orderHistoryAction(tenantId: string, id: string) {
  return withAuth((t) => orderHistoryApi(t, tenantId, id));
}
export async function orderBOMAction(tenantId: string, id: string) {
  return withAuth((t) => orderBOMApi(t, tenantId, id));
}
export async function publishBOMAction(tenantId: string, id: string) {
  return withAuth((t) => publishBOMApi(t, tenantId, id));
}
export async function reviseBOMAction(tenantId: string, id: string, code: string, version: string) {
  return withAuth((t) => reviseBOMApi(t, tenantId, id, code, version));
}

export async function listRoutingsAction(tenantId: string, productId?: string, page = 1) { return withAuth((t) => routingApi.listRoutingsApi(t, tenantId, productId, page)); }
export async function saveRoutingAction(tenantId: string, input: ProductionRouting, update: boolean) { return withAuth((t) => routingApi.saveRoutingApi(t, tenantId, input, update)); }
export async function publishRoutingAction(tenantId: string, id: string) { return withAuth((t) => routingApi.publishRoutingApi(t, tenantId, id)); }
export async function reviseRoutingAction(tenantId: string, id: string, version: string) { return withAuth((t) => routingApi.reviseRoutingApi(t, tenantId, id, version)); }
export async function productionResourcesAction(tenantId: string) { return withAuth((t) => routingApi.productionResourcesApi(t, tenantId)); }
export async function saveWorkCenterAction(tenantId: string, input: WorkCenter) { return withAuth((t) => routingApi.saveWorkCenterApi(t, tenantId, input)); }
export async function saveProductionResourceAction(tenantId: string, input: ProductionResource) { return withAuth((t) => routingApi.saveProductionResourceApi(t, tenantId, input)); }
export async function assignRoutingAction(tenantId: string, id: string, routingId: string | null) { return withAuth((t) => routingApi.assignRoutingApi(t, tenantId, id, routingId)); }
export async function orderRoutingAction(tenantId: string, id: string) { return withAuth((t) => routingApi.orderRoutingApi(t, tenantId, id)); }
export async function listOperationsAction(tenantId: string, id: string) { return withAuth((t) => routingApi.listOperationsApi(t, tenantId, id)); }
export async function recordOperationAction(tenantId: string, id: string, operationId: string, input: OperationInput) { return withAuth((t) => routingApi.recordOperationApi(t, tenantId, id, operationId, input)); }

export async function trackingInfoAction(tenantId: string, variantId: string, warehouseId?: string) { return withAuth((t) => routingApi.trackingInfoApi(t, tenantId, variantId, warehouseId)); }
export async function orderAvailabilityAction(tenantId: string, id: string) { return withAuth((t) => routingApi.orderAvailabilityApi(t, tenantId, id)); }

export async function qualityTemplatesAction(tenantId: string, page = 1) { return withAuth((t) => qualityApi.qualityTemplatesApi(t, tenantId, page)); }
export async function createQualityTemplateAction(tenantId: string, input: QualityTemplate) { return withAuth((t) => qualityApi.createQualityTemplateApi(t, tenantId, input)); }
export async function listQualityAction(tenantId: string, order: string, page = 1) { return withAuth((t) => qualityApi.listQualityApi(t, tenantId, order, page)); }
export async function recordQualityAction(tenantId: string, order: string, input: QualityInput) { return withAuth((t) => qualityApi.recordQualityApi(t, tenantId, order, input)); }
export async function approveQualityAction(tenantId: string, order: string, id: string) { return withAuth((t) => qualityApi.approveQualityApi(t, tenantId, order, id)); }

export async function qualityTargetsAction(tenantId: string, order: string) { return withAuth((t) => qualityApi.qualityTargetsApi(t, tenantId, order)); }

export async function genealogyAction(tenantId: string, variant: string, batch: string, serial: string, page = 1) { return withAuth((t) => qualityApi.genealogyApi(t, tenantId, variant, batch, serial, page)); }

export async function outputSummaryAction(tenantId: string, order: string) { return withAuth((t) => qualityApi.outputSummaryApi(t, tenantId, order)); }

export async function reworkAction(tenantId: string, order: string) { return withAuth((t) => qualityApi.reworkApi(t, tenantId, order)); }
export async function reworkSourcesAction(tenantId: string, order: string, page = 1) { return withAuth((t) => qualityApi.reworkSourcesApi(t, tenantId, order, page)); }
export async function linkReworkAction(tenantId: string, order: string, input: import('../api/quality').ReworkInput) { return withAuth((t) => qualityApi.linkReworkApi(t, tenantId, order, input)); }

export async function listStandardsAction(tenantId: string, productId?: string, page = 1) { return withAuth(t => standardApi.listStandardsApi(t, tenantId, productId, page)); }
export async function createStandardAction(tenantId: string, input: import('../api/standard').StandardCost) { return withAuth(t => standardApi.createStandardApi(t, tenantId, input)); }
export async function publishStandardAction(tenantId: string, id: string) { return withAuth(t => standardApi.publishStandardApi(t, tenantId, id)); }
export async function assignStandardAction(tenantId: string, order: string, id: string | null) { return withAuth(t => standardApi.assignStandardApi(t, tenantId, order, id)); }
export async function compareStandardAction(tenantId: string, order: string) { return withAuth(t => standardApi.compareStandardApi(t, tenantId, order)); }

export async function outputPlanAction(tenantId: string, order: string) { return withAuth(t => outputsApi.outputPlanApi(t, tenantId, order)); }
export async function saveOutputPlanAction(tenantId: string, order: string, body: import('../api/outputs').OutputPlan) { return withAuth(t => outputsApi.saveOutputPlanApi(t, tenantId, order, body)); }

export async function demandsAction(tenantId: string, order: string) { return withAuth(t => demandApi.demandsApi(t, tenantId, order)); }
export async function demandOptionsAction(tenantId: string, order: string, source: string, page = 1) { return withAuth(t => demandApi.demandOptionsApi(t, tenantId, order, source, page)); }
export async function saveDemandsAction(tenantId: string, order: string, rows: import('../api/demands').DemandAllocation[]) { return withAuth(t => demandApi.saveDemandsApi(t, tenantId, order, rows)); }

export async function overheadRulesAction(tenantId: string, page = 1) { return withAuth(t => advancedCostsApi.overheadRulesApi(t, tenantId, page)); }
export async function createOverheadRuleAction(tenantId: string, body: import('../api/advanced-costs').OverheadRule) { return withAuth(t => advancedCostsApi.createOverheadRuleApi(t, tenantId, body)); }
export async function publishOverheadAction(tenantId: string, id: string) { return withAuth(t => advancedCostsApi.publishOverheadApi(t, tenantId, id)); }
export async function overheadApplicationsAction(tenantId: string, order: string) { return withAuth(t => advancedCostsApi.overheadApplicationsApi(t, tenantId, order)); }
export async function applyOverheadAction(tenantId: string, order: string, body: import('../api/advanced-costs').ApplyOverheadInput) { return withAuth(t => advancedCostsApi.applyOverheadApi(t, tenantId, order, body)); }
export async function reverseOverheadAction(tenantId: string, order: string, id: string, reason: string) { return withAuth(t => advancedCostsApi.reverseOverheadApi(t, tenantId, order, id, reason)); }
export async function wipAtAction(tenantId: string, order: string, date: string, page = 1) { return withAuth(t => advancedCostsApi.wipAtApi(t, tenantId, order, date, page)); }

export async function subcontractsAction(tenantId: string, order: string) { return withAuth(t => subcontractsApi.subcontractsApi(t, tenantId, order)); }
export async function createSubcontractAction(tenantId: string, order: string, body: import('../api/subcontracts').SubcontractInput) { return withAuth(t => subcontractsApi.createSubcontractApi(t, tenantId, order, body)); }
export async function subcontractEventAction(tenantId: string, order: string, sub: string, body: import('../api/subcontracts').SubcontractEventInput) { return withAuth(t => subcontractsApi.subcontractEventApi(t, tenantId, order, sub, body)); }
export async function closeSubcontractAction(tenantId: string, order: string, sub: string) { return withAuth(t => subcontractsApi.closeSubcontractApi(t, tenantId, order, sub)); }
export async function reverseSubcontractEventAction(tenantId: string, order: string, sub: string, event: string, reason: string) { return withAuth(t => subcontractsApi.reverseSubcontractEventApi(t, tenantId, order, sub, event, reason)); }

export async function subcontractStateAction(tenantId: string, order: string, sub: string, target: string, reason: string) { return withAuth(t => subcontractsApi.subcontractStateApi(t, tenantId, order, sub, target, reason)); }
