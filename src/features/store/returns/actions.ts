'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type { Return, ReturnInput, ReturnKind, Returnable } from './types';

const BASE: Record<ReturnKind, string> = { purchase: '/store/purchase-returns', sale: '/store/sale-returns' };
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
const refresh = (tenantId: string) => {
  revalidatePath(`/tenants/${tenantId}/store/invoices`);
  revalidatePath(`/retail/${tenantId}/invoices`);
};

export async function listReturnsAction(kind: ReturnKind, tenantId: string, params: ListParams): Promise<ListPage<Return> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<Return[]>(`${BASE[kind]}?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function getReturnAction(kind: ReturnKind, tenantId: string, id: string) {
  return run(() => apiAuthed<Return>(`${BASE[kind]}/${id}`, { tenantId }));
}
export async function returnMetaAction(kind: ReturnKind, tenantId: string) {
  return run(() => apiAuthed<{ next_number: number }>(`${BASE[kind]}/meta`, { tenantId }));
}
/** ردیف‌های کالای قابل برگشت فاکتور اصلی (exclude: برگشت در حال ویرایش) */
export async function returnableAction(kind: ReturnKind, tenantId: string, invoiceId: string, exclude?: string) {
  return run(() => apiAuthed<Returnable>(`${BASE[kind]}/returnable/${invoiceId}`, { tenantId, query: exclude ? { exclude } : {} }));
}
export async function createReturnAction(kind: ReturnKind, tenantId: string, body: ReturnInput) {
  const r = await run(() => apiAuthed<Return>(BASE[kind], { tenantId, method: 'POST', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function updateReturnAction(kind: ReturnKind, tenantId: string, id: string, body: ReturnInput) {
  const r = await run(() => apiAuthed<Return>(`${BASE[kind]}/${id}`, { tenantId, method: 'PUT', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function deleteReturnAction(kind: ReturnKind, tenantId: string, id: string) {
  const r = await run(() => apiAuthed<unknown>(`${BASE[kind]}/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function uploadReturnAttachmentAction(kind: ReturnKind, tenantId: string, id: string, form: FormData): Promise<ActionResult<{ attachment_name: string }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}${BASE[kind]}/${id}/attachment`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId }, body: form });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) return { status: 'error', message: payload?.error?.message ?? 'بارگذاری پیوست ناموفق بود' };
    return { status: 'success', data: payload.data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
export async function deleteReturnAttachmentAction(kind: ReturnKind, tenantId: string, id: string) {
  return run(() => apiAuthed<unknown>(`${BASE[kind]}/${id}/attachment`, { tenantId, method: 'DELETE' }));
}
