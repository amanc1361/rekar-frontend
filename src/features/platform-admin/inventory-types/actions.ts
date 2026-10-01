'use server';

import { revalidatePath } from 'next/cache';
import { adminFetch } from '../api';
import { getAdminToken } from '../actions';
import type { MappingField, TransactionType, ValueSource } from '@/features/inventory/transactions/types';

// ── انواع عملیات انبار و نگاشت حسابداری: actionهای مدیر پلتفرم ─────────

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };
const BASE = '/platform-admin/inventory-types';

async function call<T>(path: string, options: Parameters<typeof adminFetch>[2] = {}, revalidate = false): Promise<R<T>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const data = await adminFetch<T>(BASE + path, token, options);
    if (revalidate) revalidatePath(BASE, 'page');
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا در ارتباط با سرور' };
  }
}

export async function listInventoryTypesAction(): Promise<R<TransactionType[]>> {
  return call('');
}

// انبار مقصد و «سیستمی» ساختاری‌اند (جفت انتقال) و از این فرم تغییر نمی‌کنند
export type InventoryTypeInput = Omit<TransactionType, 'id' | 'accounting_document_code' | 'in_use' | 'requires_destination_warehouse' | 'is_system'>;

export async function saveInventoryTypeAction(id: string | null, body: InventoryTypeInput): Promise<R<TransactionType>> {
  return call(id ? `/${id}` : '', { method: id ? 'PUT' : 'POST', body }, true);
}

export async function getMappingsAction(id: string): Promise<R<{ fields: MappingField[]; value_sources: ValueSource[] }>> {
  return call(`/${id}/mappings`);
}

export async function saveMappingsAction(id: string, mappings: { field_id: string; value_source: ValueSource }[]): Promise<R<{ fields: MappingField[] }>> {
  return call(`/${id}/mappings`, { method: 'PUT', body: { mappings } }, true);
}
