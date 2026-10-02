'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';
import type { ImportKind, ImportModule, ImportResult, InspectResult, VoucherBatch } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** درخواست چندبخشی (فایل) با پاسخ JSON؛ پاسخ HTML (خطای دروازه) پیام روشن می‌دهد */
async function multipart<T>(tenantId: string, path: string, form: FormData): Promise<ActionResult<T>> {
  try {
    const token = await getAccessToken();
    if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
    const res = await fetch(`${API_URL}${path}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId }, body: form });
    const text = await res.text();
    if (text.trim().startsWith('<')) return { status: 'error', message: `سرور به‌جای داده یک صفحه‌ی وب برگرداند (کد ${res.status}).` };
    const payload = JSON.parse(text);
    if (!payload.success) return { status: 'error', message: payload.error?.message ?? 'خطا در ورود از اکسل' };
    return { status: 'success', data: payload.data as T };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function importKindsAction(tenantId: string, module: ImportModule) {
  return run(() => apiAuthed<ImportKind[]>('/imports/kinds', { tenantId, query: { module } }));
}

export async function inspectAction(tenantId: string, kind: string, form: FormData) {
  return multipart<InspectResult>(tenantId, `/imports/${kind}/inspect`, form);
}

/** form: file، sheet، mapping (JSON)، dry_run، و برای اسناد status */
export async function runImportAction(tenantId: string, kind: string, form: FormData) {
  return multipart<ImportResult>(tenantId, `/imports/${kind}/run`, form);
}

/** فایل نمونه (base64 برای ساخت Blob در مرورگر) */
export async function templateAction(tenantId: string, kind: string): Promise<ActionResult<string>> {
  try {
    const token = await getAccessToken();
    if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
    const res = await fetch(`${API_URL}/imports/${kind}/template`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
    if (!res.ok) return { status: 'error', message: `دریافت فایل نمونه ناموفق بود (کد ${res.status})` };
    return { status: 'success', data: Buffer.from(await res.arrayBuffer()).toString('base64') };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function voucherBatchesAction(tenantId: string) {
  return run(() => apiAuthed<VoucherBatch[]>('/imports/voucher-batches', { tenantId }));
}

export async function deleteVoucherBatchAction(tenantId: string, id: string) {
  return run(() => apiAuthed<{ deleted: number; skipped_final: number }>(`/imports/voucher-batches/${id}`, { tenantId, method: 'DELETE' }));
}
