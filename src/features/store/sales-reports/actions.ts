'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

export type ReportColumn = { key: string; header: string; kind: 'text' | 'number' | 'date' | 'enum'; total: boolean; no_filter?: boolean; no_sort?: boolean;
  options?: { value: string; label: string }[] };
export type ReportFilter = 'party_id' | 'party_type' | 'variant_id' | 'category_id' | 'warehouse_id' | 'service_id' | 'employee_id';
export type ReportMeta = { key: string; title: string; group: 'sales' | 'purchases' | 'services' | 'profit'; columns: ReportColumn[];
  filters: ReportFilter[]; required: ReportFilter[]; default_sort: string; desc: boolean };
export type Row = Record<string, string | number | null>;

/** گزارش‌هایی که کاربر دسترسی دارد (تعریف ستون‌ها از سرور) */
export async function listSalesReportsAction(tenantId: string): Promise<ActionResult<ReportMeta[]>> {
  try {
    return { status: 'success', data: await apiAuthed<ReportMeta[]>('/store/sales-reports', { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function runSalesReportAction(tenantId: string, key: string, p: ListParams):
  Promise<(ListPage<Row> & { totals: Record<string, string | number | null> }) | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<{ rows: Row[]; totals: Record<string, string | number | null> }>(`/store/sales-reports/${key}?${listQueryString(p)}`, { tenantId });
    return { items: r.data.rows, totals: r.data.totals, total: r.meta?.total ?? r.data.rows.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}

/** Excel سرور: همه‌ی ردیف‌های منطبق با فیلتر، اعداد عددی، سربرگ با شرکت و فیلترها */
export async function salesReportExcelAction(tenantId: string, key: string, query: Record<string, string>): Promise<ActionResult<{ data: string; filename: string }>> {
  try {
    const token = await getAccessToken();
    const q = new URLSearchParams({ ...query, format: 'xlsx' });
    const res = await fetch(`${API_URL}/store/sales-reports/${key}?${q}`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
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
