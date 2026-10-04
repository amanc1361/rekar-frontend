'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import type { ActionResult } from '@/features/auth/types';
import type { CardRow, CardTotals, Filters, KardexOpening, KardexRow, KardexTotals, Layer, Method, Piece } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';
const B = '/inventory/accounting-reports';

function qs(method: Method, f: Filters, page?: number, pageSize?: number) {
  const q = new URLSearchParams({ method });
  for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
  if (page) q.set('page', String(page));
  if (pageSize) q.set('page_size', String(pageSize));
  return q.toString();
}

export async function stockCardAction(tenantId: string, method: Method, f: Filters, page: number, pageSize: number):
  Promise<ActionResult<{ rows: CardRow[]; totals: CardTotals; method_title: string; total: number }>> {
  try {
    const r = await apiAuthedWithMeta<{ rows: CardRow[]; totals: CardTotals; method_title: string }>(`${B}/stock-card?${qs(method, f, page, pageSize)}`, { tenantId });
    return { status: 'success', data: { ...r.data, total: r.meta?.total ?? r.data.rows.length } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function kardexAction(tenantId: string, method: Method, f: Filters, page: number, pageSize: number):
  Promise<ActionResult<{ rows: KardexRow[]; openings: KardexOpening[]; totals: KardexTotals; method_title: string; total: number }>> {
  try {
    const r = await apiAuthedWithMeta<{ rows: KardexRow[]; openings: KardexOpening[]; totals: KardexTotals; method_title: string }>(
      `${B}/kardex?${qs(method, f, page, pageSize)}`, { tenantId });
    return { status: 'success', data: { ...r.data, total: r.meta?.total ?? r.data.rows.length } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function fifoIssueAction(tenantId: string, movementId: string): Promise<ActionResult<Piece[]>> {
  try {
    return { status: 'success', data: await apiAuthed<Piece[]>(`${B}/fifo/issues/${movementId}`, { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function fifoLayersAction(tenantId: string, variantId: string, asOf: string, warehouseId: string):
  Promise<ActionResult<{ layers: Layer[]; deficit_qty: string; deficit_value: string }>> {
  try {
    const q = new URLSearchParams({ variant_id: variantId, as_of: asOf });
    if (warehouseId) q.set('warehouse_id', warehouseId);
    return { status: 'success', data: await apiAuthed(`${B}/fifo/layers?${q}`, { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** خروجی Excel تولیدشده در سرور (همه‌ی ردیف‌های منطبق با فیلتر؛ مجوز در Backend دوباره بررسی می‌شود) */
export async function excelAction(tenantId: string, kind: 'stock-card' | 'kardex', method: Method, f: Filters):
  Promise<ActionResult<{ data: string; filename: string }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}${B}/${kind}?${qs(method, f)}&format=xlsx`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
    if (!res.ok) {
      const p = await res.json().catch(() => null);
      return { status: 'error', message: p?.error?.message ?? 'تهیه‌ی خروجی Excel ناموفق بود' };
    }
    const filename = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'report.xlsx';
    return { status: 'success', data: { data: Buffer.from(await res.arrayBuffer()).toString('base64'), filename } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
