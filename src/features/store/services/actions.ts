'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type { Service, ServiceInput } from './types';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

const B = '/store/services';
const refresh = (tenantId: string) => {
  revalidatePath(`/tenants/${tenantId}/store/services`);
  revalidatePath(`/retail/${tenantId}/services`);
};

/** فهرست با پروتکل مشترک ServerDataTable؛ extra: status، q */
export async function listServicesAction(tenantId: string, params: ListParams): Promise<ListPage<Service> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<Service[]>(`${B}?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function getServiceAction(tenantId: string, id: string) {
  return run(() => apiAuthed<Service>(`${B}/${id}`, { tenantId }));
}
/** پیشنهاد واحد: واحدهای ثبت‌شده‌ی قبلی خدمات */
export async function listServiceUnitsAction(tenantId: string) {
  return run(() => apiAuthed<string[]>(`${B}/units`, { tenantId }));
}
/** پیشنهاد کد (بیشترین کد عددی + ۱) */
export async function nextServiceCodeAction(tenantId: string) {
  return run(() => apiAuthed<{ code: string }>(`${B}/next-code`, { tenantId }));
}
export async function createServiceAction(tenantId: string, body: ServiceInput) {
  const r = await run(() => apiAuthed<Service>(B, { tenantId, method: 'POST', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function updateServiceAction(tenantId: string, id: string, body: ServiceInput) {
  const r = await run(() => apiAuthed<Service>(`${B}/${id}`, { tenantId, method: 'PUT', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function deleteServiceAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<unknown>(`${B}/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
