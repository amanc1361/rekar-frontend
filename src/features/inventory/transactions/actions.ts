'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';
import type { AvailableBatch, Direction, SaveTransactionRequest, Transaction, TransactionType, TxStatus } from './types';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

const listPath = (tenantId: string) => `/tenants/${tenantId}/inventory/documents`;

export async function listTransactionTypesAction(tenantId: string, direction?: Direction): Promise<ActionResult<TransactionType[]>> {
  return run(() => apiAuthed<TransactionType[]>('/inventory/transaction-types', { tenantId, query: direction ? { direction } : {} }));
}

export async function listTransactionsAction(
  tenantId: string, f: { direction?: Direction; status?: TxStatus; warehouse_id?: string; from?: string; to?: string; page?: number; per_page?: number },
): Promise<ActionResult<{ items: Transaction[]; total: number }>> {
  return run(async () => {
    const q: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== '') q[k] = v as string | number;
    const r = await apiAuthedWithMeta<Transaction[]>('/inventory/transactions', { tenantId, query: q });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  });
}

export async function getTransactionAction(tenantId: string, id: string): Promise<ActionResult<Transaction>> {
  return run(() => apiAuthed<Transaction>(`/inventory/transactions/${id}`, { tenantId }));
}

export async function createTransactionAction(tenantId: string, body: SaveTransactionRequest): Promise<ActionResult<Transaction>> {
  const r = await run(() => apiAuthed<Transaction>('/inventory/transactions', { tenantId, method: 'POST', body }));
  if (r.status === 'success') revalidatePath(listPath(tenantId));
  return r;
}

export async function updateTransactionAction(tenantId: string, id: string, body: SaveTransactionRequest): Promise<ActionResult<Transaction>> {
  const r = await run(() => apiAuthed<Transaction>(`/inventory/transactions/${id}`, { tenantId, method: 'PUT', body }));
  if (r.status === 'success') revalidatePath(listPath(tenantId), 'layout');
  return r;
}

export async function deleteTransactionAction(tenantId: string, id: string): Promise<ActionResult<null>> {
  const r = await run(() => apiAuthed<null>(`/inventory/transactions/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') revalidatePath(listPath(tenantId));
  return r;
}

/** قطعی‌سازی اتمی: موجودی + سند حسابداری موقت، یا هیچ (پیام دقیق خطای حسابداری) */
export async function finalizeTransactionAction(tenantId: string, id: string): Promise<ActionResult<Transaction>> {
  const r = await run(() => apiAuthed<Transaction>(`/inventory/transactions/${id}/finalize`, { tenantId, method: 'POST' }));
  if (r.status === 'success') revalidatePath(listPath(tenantId), 'layout');
  return r;
}

export async function cancelTransactionAction(tenantId: string, id: string, reason: string): Promise<ActionResult<Transaction>> {
  const r = await run(() => apiAuthed<Transaction>(`/inventory/transactions/${id}/cancel`, { tenantId, method: 'POST', body: { reason } }));
  if (r.status === 'success') revalidatePath(listPath(tenantId), 'layout');
  return r;
}

export async function availableBatchesAction(tenantId: string, variantId: string, warehouseId: string): Promise<ActionResult<AvailableBatch[]>> {
  return run(() => apiAuthed<AvailableBatch[]>('/inventory/batches/available', { tenantId, query: { variant_id: variantId, warehouse_id: warehouseId } }));
}
