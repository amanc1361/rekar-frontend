'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';
import type { BatchCount, CountLine, LineFilter, SerialCount, StockCount } from './types';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

const B = '/inventory/stock-counts';
const page = (tenantId: string) => `/tenants/${tenantId}/inventory/stock-counts`;

export async function listCountsAction(tenantId: string) {
  return run(() => apiAuthed<StockCount[]>(B, { tenantId }));
}
export async function getCountAction(tenantId: string, id: string) {
  return run(() => apiAuthed<StockCount>(`${B}/${id}`, { tenantId }));
}
export async function createCountAction(tenantId: string, body: { warehouse_id: string; title: string; description: string }) {
  const r = await run(() => apiAuthed<StockCount>(B, { tenantId, method: 'POST', body }));
  if (r.status === 'success') revalidatePath(page(tenantId));
  return r;
}
export async function updateCountAction(tenantId: string, id: string, body: { title: string; description: string }) {
  return run(() => apiAuthed<StockCount>(`${B}/${id}`, { tenantId, method: 'PUT', body }));
}
export async function deleteCountAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<unknown>(`${B}/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') revalidatePath(page(tenantId));
  return r;
}
export async function countLinesAction(tenantId: string, id: string, f: { status?: LineFilter; q?: string; page?: number; per_page?: number }) {
  return run(async () => {
    const r = await apiAuthedWithMeta<CountLine[]>(`${B}/${id}/lines`, {
      tenantId, query: { status: f.status && f.status !== 'all' ? f.status : undefined, q: f.q || undefined, page: f.page ?? 1, per_page: f.per_page ?? 100 },
    });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  });
}
export async function addCountLinesAction(tenantId: string, id: string, variantIds: string[]) {
  return run(() => apiAuthed<{ added: number }>(`${B}/${id}/lines`, { tenantId, method: 'POST', body: { variant_ids: variantIds } }));
}
export async function loadWarehouseProductsAction(tenantId: string, id: string) {
  return run(() => apiAuthed<{ added: number }>(`${B}/${id}/load-warehouse-products`, { tenantId, method: 'POST' }));
}
export async function removeCountLineAction(tenantId: string, id: string, lineId: string) {
  return run(() => apiAuthed<unknown>(`${B}/${id}/lines/${lineId}`, { tenantId, method: 'DELETE' }));
}
export async function startCountAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<StockCount>(`${B}/${id}/start`, { tenantId, method: 'POST' }));
  if (r.status === 'success') revalidatePath(page(tenantId), 'layout');
  return r;
}
/** شمارش یک ردیف. qty null = پاک کردن شمارش (نه صفر). version: نسخه‌ای که کاربر دیده */
export async function setLineCountAction(tenantId: string, id: string, lineId: string, qty: string | null, unitId: string | null, version: number) {
  return run(() => apiAuthed<CountLine>(`${B}/${id}/lines/${lineId}/count`, {
    tenantId, method: 'PATCH', body: { counted_quantity: qty, count_unit_id: unitId, version },
  }));
}
export async function setLineBatchesAction(tenantId: string, id: string, lineId: string, version: number,
  batches: { batch_number: string; counted_quantity: string; production_date?: string | null; expiration_date?: string | null }[]) {
  return run(() => apiAuthed<CountLine>(`${B}/${id}/lines/${lineId}/batches`, { tenantId, method: 'PUT', body: { version, batches } }));
}
export async function setLineSerialsAction(tenantId: string, id: string, lineId: string, version: number, serials: string[]) {
  return run(() => apiAuthed<CountLine>(`${B}/${id}/lines/${lineId}/serials`, { tenantId, method: 'PUT', body: { version, serials } }));
}
export async function lineTrackingAction(tenantId: string, id: string, lineId: string) {
  return run(() => apiAuthed<{ batches: BatchCount[]; serials: SerialCount[] }>(`${B}/${id}/lines/${lineId}/tracking`, { tenantId }));
}
export async function lineByBarcodeAction(tenantId: string, id: string, code: string) {
  return run(() => apiAuthed<{ line: CountLine; unit_id: string | null }>(`${B}/${id}/barcode/${encodeURIComponent(code)}`, { tenantId }));
}
export async function finalizeCountAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<{ already_finalized: boolean; shortage_issue_transaction_id: string | null; surplus_receipt_transaction_id: string | null }>(
    `${B}/${id}/finalize`, { tenantId, method: 'POST' }));
  if (r.status === 'success') revalidatePath(page(tenantId), 'layout');
  return r;
}
export async function cancelCountAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<StockCount>(`${B}/${id}/cancel`, { tenantId, method: 'POST' }));
  if (r.status === 'success') revalidatePath(page(tenantId), 'layout');
  return r;
}
