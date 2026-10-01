'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';
import type { InventoryBatch, InventorySerial, SerialStatus, StockCount } from '@/types/api';

// ── بچ/سری ساخت و انقضا ──────────────────────────────────────

export async function listBatchesAction(tenantId: string, productId: string, warehouseId?: string): Promise<ActionResult<InventoryBatch[]>> {
  try {
    const data = await apiAuthed<InventoryBatch[]>(`/inventory/products/${productId}/batches`, {
      tenantId, query: warehouseId ? { warehouse_id: warehouseId } : undefined,
    });
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createBatchAction(tenantId: string, input: {
  product_id: string; warehouse_id: string; batch_number: string;
  manufacture_date?: string; expiry_date?: string; quantity: string; unit_cost: string;
}): Promise<ActionResult<InventoryBatch>> {
  try {
    const data = await apiAuthed<InventoryBatch>('/inventory/batches', {
      method: 'POST', tenantId, body: input,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listExpiringBatchesAction(tenantId: string, withinDays = 90): Promise<ActionResult<InventoryBatch[]>> {
  try {
    const data = await apiAuthed<InventoryBatch[]>('/inventory/reports/expiring-batches', {
      tenantId, query: { within_days: String(withinDays) },
    });
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── شماره سریال ──────────────────────────────────────────────

export async function listSerialsAction(tenantId: string, productId: string, status?: SerialStatus): Promise<ActionResult<InventorySerial[]>> {
  try {
    const data = await apiAuthed<InventorySerial[]>(`/inventory/products/${productId}/serials`, {
      tenantId, query: status ? { status } : undefined,
    });
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createSerialsAction(tenantId: string, input: {
  product_id: string; warehouse_id?: string; serial_numbers: string[]; unit_cost: string; batch_id?: string;
}): Promise<ActionResult<InventorySerial[]>> {
  try {
    const data = await apiAuthed<InventorySerial[]>('/inventory/serials', {
      method: 'POST', tenantId, body: input,
    });
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateSerialStatusAction(tenantId: string, id: string, status: SerialStatus, warehouseId?: string): Promise<ActionResult<{ success: boolean }>> {
  try {
    const data = await apiAuthed<{ success: boolean }>(`/inventory/serials/${id}/status`, {
      method: 'PUT', tenantId, body: { status, warehouse_id: warehouseId },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── انبارگردانی ──────────────────────────────────────────────

export async function listStockCountsAction(tenantId: string): Promise<ActionResult<StockCount[]>> {
  try {
    const data = await apiAuthed<StockCount[]>('/inventory/stock-counts', { tenantId });
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getStockCountAction(tenantId: string, id: string): Promise<ActionResult<StockCount>> {
  try {
    const data = await apiAuthed<StockCount>(`/inventory/stock-counts/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function startStockCountAction(tenantId: string, warehouseId: string, description: string): Promise<ActionResult<StockCount>> {
  try {
    const data = await apiAuthed<StockCount>('/inventory/stock-counts', {
      method: 'POST', tenantId, body: { warehouse_id: warehouseId, description },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function recordStockCountAction(tenantId: string, id: string, lines: { variant_id: string; counted_quantity: string; note?: string }[]): Promise<ActionResult<StockCount>> {
  try {
    const data = await apiAuthed<StockCount>(`/inventory/stock-counts/${id}/record`, {
      method: 'PUT', tenantId, body: { lines },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function finalizeStockCountAction(tenantId: string, id: string): Promise<ActionResult<StockCount>> {
  try {
    const data = await apiAuthed<StockCount>(`/inventory/stock-counts/${id}/finalize`, {
      method: 'POST', tenantId,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function cancelStockCountAction(tenantId: string, id: string): Promise<ActionResult<{ success: boolean }>> {
  try {
    const data = await apiAuthed<{ success: boolean }>(`/inventory/stock-counts/${id}/cancel`, {
      method: 'POST', tenantId,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
