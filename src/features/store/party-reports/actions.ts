'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type { AgingReportData, BalanceRow, BalanceTotals, CustomerRow, CustomerTotals, LastRow, Ledger, Nature } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';
const B = '/store/party-reports';

export async function balancesAction(tenantId: string, nature: Nature, p: ListParams): Promise<(ListPage<BalanceRow> & { totals: BalanceTotals }) | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<{ rows: BalanceRow[]; totals: BalanceTotals }>(`${B}/balances/${nature}?${listQueryString(p)}`, { tenantId });
    return { items: r.data.rows, totals: r.data.totals, total: r.meta?.total ?? r.data.rows.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function customersAction(tenantId: string, p: ListParams): Promise<(ListPage<CustomerRow> & { totals: CustomerTotals }) | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<{ rows: CustomerRow[]; totals: CustomerTotals }>(`${B}/customers?${listQueryString(p)}`, { tenantId });
    return { items: r.data.rows, totals: r.data.totals, total: r.meta?.total ?? r.data.rows.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function lastTransactionsAction(tenantId: string, p: ListParams): Promise<ListPage<LastRow> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<LastRow[]>(`${B}/last-transactions?${listQueryString(p)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function agingAction(tenantId: string, direction: 'receivable' | 'payable'): Promise<ActionResult<AgingReportData>> {
  try {
    return { status: 'success', data: await apiAuthed<AgingReportData>(`${B}/aging/${direction}`, { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
export async function ledgerAction(tenantId: string, partyId: string, query: Record<string, string>): Promise<ActionResult<Ledger>> {
  try {
    return { status: 'success', data: await apiAuthed<Ledger>(`${B}/ledger/${partyId}?${new URLSearchParams(query)}`, { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
/** فایل تولیدشده در سرور (Excel یا PDF) به‌صورت base64 */
export async function fileAction(tenantId: string, path: string): Promise<ActionResult<{ data: string; filename: string; type: string }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}${B}${path}`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
    if (!res.ok) {
      const p = await res.json().catch(() => null);
      return { status: 'error', message: p?.error?.message ?? 'تهیه‌ی فایل ناموفق بود' };
    }
    const filename = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'report';
    return { status: 'success', data: { data: Buffer.from(await res.arrayBuffer()).toString('base64'), filename, type: res.headers.get('content-type') ?? '' } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
