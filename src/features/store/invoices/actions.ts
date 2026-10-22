'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type { GoodsItem, Invoice, InvoiceInput, InvoiceKind, InvoiceMeta, PartyInfo, StockLevel } from './types';

const BASE: Record<InvoiceKind, string> = { purchase: '/store/purchase-invoices', sale: '/store/sale-invoices', proforma: '/store/proforma-invoices' };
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

export async function listInvoicesAction(kind: InvoiceKind, tenantId: string, params: ListParams): Promise<ListPage<Invoice> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<Invoice[]>(`${BASE[kind]}?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function getInvoiceAction(kind: InvoiceKind, tenantId: string, id: string) {
  return run(() => apiAuthed<Invoice>(`${BASE[kind]}/${id}`, { tenantId }));
}
export async function invoiceMetaAction(kind: InvoiceKind, tenantId: string) {
  return run(() => apiAuthed<InvoiceMeta>(`${BASE[kind]}/meta`, { tenantId }));
}
/** جست‌وجوی کالا؛ موجودی انبار ردیف (warehouseId) در هر نتیجه */
export async function searchInvoiceGoodsAction(kind: InvoiceKind, tenantId: string, q: string, warehouseId?: string | null) {
  return run(() => apiAuthed<GoodsItem[]>(`${BASE[kind]}/goods`, { tenantId, query: { q, limit: 20, ...(warehouseId ? { warehouse_id: warehouseId } : {}) } }));
}
export async function invoicePartyInfoAction(kind: InvoiceKind, tenantId: string, partyId: string) {
  return run(() => apiAuthed<PartyInfo>(`${BASE[kind]}/party-info/${partyId}`, { tenantId }));
}
export async function createInvoiceAction(kind: InvoiceKind, tenantId: string, body: InvoiceInput) {
  const r = await run(() => apiAuthed<Invoice>(BASE[kind], { tenantId, method: 'POST', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function updateInvoiceAction(kind: InvoiceKind, tenantId: string, id: string, body: InvoiceInput) {
  const r = await run(() => apiAuthed<Invoice>(`${BASE[kind]}/${id}`, { tenantId, method: 'PUT', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function deleteInvoiceAction(kind: InvoiceKind, tenantId: string, id: string) {
  const r = await run(() => apiAuthed<unknown>(`${BASE[kind]}/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
/** فروش و پیش‌فاکتور: تطابق دقیق بارکد برای اسکنر (null = یافت نشد) */
export async function invoiceBarcodeAction(kind: InvoiceKind, tenantId: string, code: string, warehouseId?: string | null) {
  return run(() => apiAuthed<GoodsItem | null>(`${BASE[kind]}/barcode/${encodeURIComponent(code)}`, { tenantId, query: warehouseId ? { warehouse_id: warehouseId } : {} }));
}
/** موجودی هر (کالا، انبار) در یک درخواست (خرید و فروش) */
export async function invoiceStockLevelsAction(kind: InvoiceKind, tenantId: string, keys: { variant_id: string; warehouse_id: string }[]) {
  return run(() => apiAuthed<StockLevel[]>(`${BASE[kind]}/stock`, { tenantId, method: 'POST', body: keys }));
}
export async function uploadInvoiceAttachmentAction(kind: InvoiceKind, tenantId: string, id: string, form: FormData): Promise<ActionResult<{ attachment_name: string }>> {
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
export async function deleteInvoiceAttachmentAction(kind: InvoiceKind, tenantId: string, id: string) {
  return run(() => apiAuthed<unknown>(`${BASE[kind]}/${id}/attachment`, { tenantId, method: 'DELETE' }));
}
export async function downloadInvoiceAttachmentAction(kind: InvoiceKind, tenantId: string, id: string): Promise<ActionResult<{ data: string; type: string }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}${BASE[kind]}/${id}/attachment`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
    if (!res.ok) return { status: 'error', message: 'دریافت پیوست ناموفق بود' };
    return { status: 'success', data: { data: Buffer.from(await res.arrayBuffer()).toString('base64'), type: res.headers.get('content-type') ?? '' } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
