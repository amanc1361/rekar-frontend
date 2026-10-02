'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type { GoodsItem, PartyInfo, PurchaseInput, PurchaseInvoice, PurchaseMeta } from './types';

const B = '/store/purchase-invoices';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** فهرست با پروتکل مشترک ServerDataTable؛ extra: q */
export async function listPurchaseInvoicesAction(tenantId: string, params: ListParams): Promise<ListPage<PurchaseInvoice> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<PurchaseInvoice[]>(`${B}?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function getPurchaseInvoiceAction(tenantId: string, id: string) {
  return run(() => apiAuthed<PurchaseInvoice>(`${B}/${id}`, { tenantId }));
}
export async function purchaseMetaAction(tenantId: string) {
  return run(() => apiAuthed<PurchaseMeta>(`${B}/meta`, { tenantId }));
}
export async function searchPurchaseGoodsAction(tenantId: string, q: string) {
  return run(() => apiAuthed<GoodsItem[]>(`${B}/goods`, { tenantId, query: { q, limit: 20 } }));
}
export async function partyInfoAction(tenantId: string, partyId: string) {
  return run(() => apiAuthed<PartyInfo>(`${B}/party-info/${partyId}`, { tenantId }));
}
export async function createPurchaseInvoiceAction(tenantId: string, body: PurchaseInput) {
  const r = await run(() => apiAuthed<PurchaseInvoice>(B, { tenantId, method: 'POST', body }));
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/store/invoices`);
  return r;
}
export async function updatePurchaseInvoiceAction(tenantId: string, id: string, body: PurchaseInput) {
  const r = await run(() => apiAuthed<PurchaseInvoice>(`${B}/${id}`, { tenantId, method: 'PUT', body }));
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/store/invoices`);
  return r;
}
export async function deletePurchaseInvoiceAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<unknown>(`${B}/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/store/invoices`);
  return r;
}
/** پیوست (یک فایل، حداکثر ۲۰۰ کیلوبایت؛ اعتبارسنجی نهایی سمت سرور) */
export async function uploadPurchaseAttachmentAction(tenantId: string, id: string, form: FormData): Promise<ActionResult<{ attachment_name: string }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}${B}/${id}/attachment`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId }, body: form });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) return { status: 'error', message: payload?.error?.message ?? 'بارگذاری پیوست ناموفق بود' };
    return { status: 'success', data: payload.data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
export async function deletePurchaseAttachmentAction(tenantId: string, id: string) {
  return run(() => apiAuthed<unknown>(`${B}/${id}/attachment`, { tenantId, method: 'DELETE' }));
}
/** دانلود پیوست (base64 برای ساخت فایل در مرورگر) */
export async function downloadPurchaseAttachmentAction(tenantId: string, id: string): Promise<ActionResult<{ data: string; type: string }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}${B}/${id}/attachment`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
    if (!res.ok) return { status: 'error', message: 'دریافت پیوست ناموفق بود' };
    return { status: 'success', data: { data: Buffer.from(await res.arrayBuffer()).toString('base64'), type: res.headers.get('content-type') ?? '' } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
