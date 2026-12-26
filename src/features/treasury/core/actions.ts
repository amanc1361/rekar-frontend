'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type {
  AccountInput, AccountKind, CashAccount, Cheque, ChequeDirection, Liquidity, PartyRef, Reconciliation, TabularRow, Transfer, TransferInput,
  Turnover, Voucher, VoucherInput, VoucherKind,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';
const VOUCHER_BASE: Record<VoucherKind, string> = { receipt: '/treasury/receipts', payment: '/treasury/payments' };

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
async function page<T>(path: string, tenantId: string, params: ListParams): Promise<ListPage<T> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<T[]>(`${path}?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
const refresh = (tenantId: string) => revalidatePath(`/tenants/${tenantId}/treasury`, 'layout');
const post = <T,>(tenantId: string, path: string, body: unknown) => apiAuthed<T>(path, { tenantId, method: 'POST', body });

// ── حساب‌های نقدی ──
export async function listAccountsAction(tenantId: string, kind?: AccountKind, activeOnly = false) {
  const q = new URLSearchParams();
  if (kind) q.set('kind', kind);
  if (activeOnly) q.set('active', '1');
  return run(() => apiAuthed<CashAccount[]>(`/treasury/accounts?${q}`, { tenantId }));
}
export async function saveAccountAction(tenantId: string, id: string | null, input: AccountInput) {
  const r = await run(() => apiAuthed<CashAccount>(id ? `/treasury/accounts/${id}` : '/treasury/accounts', { tenantId, method: id ? 'PUT' : 'POST', body: input }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function deleteAccountAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<unknown>(`/treasury/accounts/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}

// ── طرف حساب (جست‌وجوی خود خزانه، مانده از Accounting) ──
export async function searchPartiesAction(tenantId: string, q: string) {
  return run(() => apiAuthed<PartyRef[]>(`/treasury/party-lookup?q=${encodeURIComponent(q)}&limit=20`, { tenantId }));
}
export async function partyInfoAction(tenantId: string, id: string) {
  return run(() => apiAuthed<PartyRef>(`/treasury/party-lookup/${id}`, { tenantId }));
}

// ── قبض‌ها ──
export async function listVouchersAction(kind: VoucherKind, tenantId: string, params: ListParams) {
  return page<Voucher>(VOUCHER_BASE[kind], tenantId, params);
}
export async function getVoucherAction(kind: VoucherKind, tenantId: string, id: string) {
  return run(() => apiAuthed<Voucher>(`${VOUCHER_BASE[kind]}/${id}`, { tenantId }));
}
export async function createVoucherAction(kind: VoucherKind, tenantId: string, input: VoucherInput) {
  const r = await run(() => post<Voucher>(tenantId, VOUCHER_BASE[kind], input));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function updateVoucherAction(kind: VoucherKind, tenantId: string, id: string, input: VoucherInput) {
  const r = await run(() => apiAuthed<Voucher>(`${VOUCHER_BASE[kind]}/${id}`, { tenantId, method: 'PUT', body: input }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function cancelVoucherAction(kind: VoucherKind, tenantId: string, id: string, reason: string) {
  const r = await run(() => post<Voucher>(tenantId, `${VOUCHER_BASE[kind]}/${id}/cancel`, { reason }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}

// ── چک‌ها ──
export async function listChequesAction(direction: ChequeDirection, tenantId: string, params: ListParams) {
  return page<Cheque>(`/treasury/cheques/${direction}`, tenantId, params);
}
export async function getChequeAction(direction: ChequeDirection, tenantId: string, id: string) {
  return run(() => apiAuthed<Cheque>(`/treasury/cheques/${direction}/${id}`, { tenantId }));
}
export async function chequeOpAction(direction: ChequeDirection, tenantId: string, id: string, op: string,
  input: { date?: string; cash_account_id?: string | null; reason?: string; description?: string; version?: number }) {
  const r = await run(() => post<Cheque>(tenantId, `/treasury/cheques/${direction}/${id}/${op}`, input));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function revertChequeAction(direction: ChequeDirection, tenantId: string, id: string, reason: string) {
  const r = await run(() => post<Cheque>(tenantId, `/treasury/cheques/${direction}/${id}/revert`, { reason }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function sendRemindersAction(tenantId: string, chequeIds: string[]) {
  return run(() => post<{ cheque_id: string; cheque_number: string; recipient: string; status: 'sent' | 'failed' | 'skipped'; message: string }[]>(
    tenantId, '/treasury/cheques/received/reminders', { cheque_ids: chequeIds }));
}

// ── انتقال وجه داخلی ──
export async function listTransfersAction(tenantId: string, params: ListParams) {
  return page<Transfer>('/treasury/internal-transfers', tenantId, params);
}
export async function getTransferAction(tenantId: string, id: string) {
  return run(() => apiAuthed<Transfer>(`/treasury/internal-transfers/${id}`, { tenantId }));
}
export async function createTransferAction(tenantId: string, input: TransferInput) {
  const r = await run(() => post<Transfer>(tenantId, '/treasury/internal-transfers', input));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function cancelTransferAction(tenantId: string, id: string, reason: string) {
  const r = await run(() => post<Transfer>(tenantId, `/treasury/internal-transfers/${id}/cancel`, { reason }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}

// ── تطبیق بانکی ──
const REC = '/treasury/reconciliations';
export async function listReconciliationsAction(tenantId: string, accountId?: string, status?: string) {
  const q = new URLSearchParams();
  if (accountId) q.set('account_id', accountId);
  if (status) q.set('status', status);
  return run(() => apiAuthed<Reconciliation[]>(`${REC}?${q}`, { tenantId }));
}
export async function getReconciliationAction(tenantId: string, id: string) {
  return run(() => apiAuthed<Reconciliation>(`${REC}/${id}`, { tenantId }));
}
export async function createReconciliationAction(tenantId: string, input: { cash_account_id: string; period_from: string; period_to: string;
  statement_opening?: string | null; statement_closing?: string | null; notes?: string }) {
  return run(() => post<Reconciliation>(tenantId, REC, input));
}
export async function addStatementLinesAction(tenantId: string, id: string, lines: { txn_date: string; direction: 'in' | 'out'; amount: string;
  description?: string; reference?: string; bank_txn_id?: string; balance?: string | null }[]) {
  return run(() => post<Reconciliation>(tenantId, `${REC}/${id}/lines`, { lines }));
}
export async function importStatementAction(tenantId: string, id: string, form: FormData): Promise<ActionResult<{ reconciliation: Reconciliation; added: number }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}${REC}/${id}/import`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId }, body: form });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) return { status: 'error', message: payload?.error?.message ?? 'خواندن فایل صورتحساب ناموفق بود' };
    return { status: 'success', data: payload.data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
export async function reconciliationAction(tenantId: string, id: string, action: 'suggest' | 'confirm' | 'finalize' | 'reopen' | 'cancel',
  body: { reason?: string; line_ids?: string[] } = {}) {
  return run(async () => {
    const r = await post<Reconciliation | { reconciliation: Reconciliation; suggested: number }>(tenantId, `${REC}/${id}/${action}`, body);
    return 'reconciliation' in r ? r : { reconciliation: r as Reconciliation, suggested: 0 };
  });
}
export async function statementLineAction(tenantId: string, id: string, lineId: string, action: 'match' | 'unmatch' | 'delete',
  body: { journal_line_id?: string; note?: string } = {}) {
  return run(() => apiAuthed<Reconciliation>(`${REC}/${id}/lines/${lineId}${action === 'delete' ? '' : '/' + action}`,
    { tenantId, method: action === 'delete' ? 'DELETE' : 'POST', body: action === 'delete' ? undefined : body }));
}
export async function reconciliationAdaptersAction(tenantId: string) {
  return run(() => apiAuthed<{ key: string; title: string }[]>('/treasury/reconciliation-adapters', { tenantId }));
}

// ── گزارش‌ها ──
export async function tabularReportAction(tenantId: string, name: string, params: ListParams):
  Promise<(ListPage<TabularRow> & { totals: Record<string, string>; title: string }) | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<{ rows: TabularRow[]; totals: Record<string, string>; title: string }>(`/treasury/reports/${name}?${listQueryString(params)}`, { tenantId });
    return { items: r.data.rows, totals: r.data.totals, title: r.data.title, total: r.meta?.total ?? r.data.rows.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function chequeSummaryAction(tenantId: string) {
  return run(() => apiAuthed<{ direction: string; status: string; count: number; amount: string }[]>('/treasury/reports/cheques-status/summary', { tenantId }));
}
export async function liquidityAction(tenantId: string, asOf?: string) {
  return run(() => apiAuthed<Liquidity>(`/treasury/reports/liquidity${asOf ? `?as_of=${asOf}` : ''}`, { tenantId }));
}
export async function turnoverAction(tenantId: string, kind: 'cash-account' | 'party', id: string, query: Record<string, string>) {
  const q = new URLSearchParams(query);
  return run(() => apiAuthed<Turnover>(`/treasury/reports/${kind}-turnover/${id}?${q}`, { tenantId }));
}
/** خروجی Excel تولیدشده در سرور (همه‌ی ردیف‌های منطبق با فیلتر) */
export async function reportExcelAction(tenantId: string, path: string): Promise<ActionResult<{ data: string; filename: string }>> {
  try {
    const token = await getAccessToken();
    const sep = path.includes('?') ? '&' : '?';
    const res = await fetch(`${API_URL}${path}${sep}format=xlsx`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
    if (!res.ok) {
      const p = await res.json().catch(() => null);
      return { status: 'error', message: p?.error?.message ?? 'تهیه‌ی خروجی Excel ناموفق بود' };
    }
    const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'report.xlsx';
    return { status: 'success', data: { data: Buffer.from(await res.arrayBuffer()).toString('base64'), filename: name } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
