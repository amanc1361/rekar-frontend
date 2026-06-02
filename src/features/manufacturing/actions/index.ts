'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import type {
  BillOfMaterials, CreateBOMInput, UpdateBOMInput, ProductionOrder, ListResult,
  MaterialIssue, CreateIssueInput, ProductionReceipt, CreateReceiptInput,
} from '../types';
import {
  listBOMsApi, getBOMApi, createBOMApi, updateBOMApi, deleteBOMApi,
  listOrdersApi, getOrderApi, createOrderApi, startOrderApi, cancelOrderApi,
  listIssuesByOrderApi, listIssuesApi, getIssueApi, createIssueApi,
  postIssueApi, cancelIssueApi, deleteIssueApi,
  listReceiptsByOrderApi, listReceiptsApi, getReceiptApi, createReceiptApi,
  postReceiptApi, cancelReceiptApi,
  completeOrderApi,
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
    destination_warehouse_id?: string;
    planned_start_date?: string;
    planned_end_date?: string;
    fiscal_year_id?: string;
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
