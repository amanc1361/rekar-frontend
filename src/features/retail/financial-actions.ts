'use server';

import { revalidatePath } from 'next/cache';
import { ApiError, getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import { listPartiesAction } from '@/features/store/parties/actions';
import { searchInvoiceGoodsAction } from '@/features/store/invoices/actions';
import { searchPartiesAction } from '@/features/treasury/core/actions';
import type { Invoice } from '@/features/store/invoices/types';
import type { Voucher, VoucherKind } from '@/features/treasury/core/types';
import { retailBase } from './access';
import { requireRetailArea, requireRetailOperation } from './server';
import { allowedVoucherMethods, financialKind, purchaseBody, purchaseSchema, voucherBody, voucherSchema, type FinancialResult, type RetailPurchaseInput, type RetailVoucherInput } from './finance';

export type FinancialOperation = 'purchase' | VoucherKind;
export type PersistedFinancialDraft = {
  operation: FinancialOperation; client_request_id: string; payload: unknown; summary: string;
  status: 'pending' | 'completed'; success_href?: string; updated_at: string;
};

const operationAccess = (operation: FinancialOperation) => operation === 'purchase' ? 'createPurchase' : operation === 'receipt' ? 'createReceipt' : 'createPayment';

async function requireDraftAccess(tenantId: string, operation: FinancialOperation) {
  await requireRetailOperation(tenantId, operationAccess(operation));
}

export async function loadFinancialDraftAction(tenantId: string, operation: FinancialOperation) {
  try {
    await requireDraftAccess(tenantId, operation);
    return { status: 'success' as const, data: await apiAuthed<{ draft: PersistedFinancialDraft | null }>(`/retail/financial-drafts/${operation}`, { tenantId }) };
  } catch (error) { return { status: 'error' as const, message: getErrorMessage(error) }; }
}

export async function saveFinancialDraftAction(tenantId: string, operation: FinancialOperation, input: { clientRequestId: string }, summary: string) {
  try {
    await requireDraftAccess(tenantId, operation);
    const body = { client_request_id: input.clientRequestId, payload: input, summary };
    return { status: 'success' as const, data: await apiAuthed<PersistedFinancialDraft>(`/retail/financial-drafts/${operation}`, { tenantId, method: 'PUT', body }) };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'RETAIL_DRAFT_EXISTS') {
      const existing = await loadFinancialDraftAction(tenantId, operation);
      if (existing.status === 'success' && existing.data.draft) return { status: 'success' as const, data: existing.data.draft };
    }
    return { status: 'error' as const, message: getErrorMessage(error) };
  }
}

export async function completeFinancialDraftAction(tenantId: string, operation: FinancialOperation, clientRequestId: string, successHref: string) {
  try {
    await requireDraftAccess(tenantId, operation);
    const data = await apiAuthed<PersistedFinancialDraft>(`/retail/financial-drafts/${operation}/complete`, { tenantId, method: 'POST', body: { client_request_id: clientRequestId, success_href: successHref } });
    return { status: 'success' as const, data };
  } catch (error) { return { status: 'error' as const, message: getErrorMessage(error) }; }
}

export async function deleteFinancialDraftAction(tenantId: string, operation: FinancialOperation, clientRequestId: string) {
  try {
    await requireDraftAccess(tenantId, operation);
    await apiAuthed(`/retail/financial-drafts/${operation}?client_request_id=${encodeURIComponent(clientRequestId)}`, { tenantId, method: 'DELETE' });
    return { status: 'success' as const };
  } catch (error) { return { status: 'error' as const, message: getErrorMessage(error) }; }
}

/** Use the official domain endpoint directly to retain error certainty lost by older action wrappers. */
async function post<T>(tenantId: string, path: string, body: unknown): Promise<FinancialResult<T>> {
  let data: T;
  try { data = await apiAuthed<T>(path, { tenantId, method: 'POST', body }); }
  catch (error) {
    const rejected = error instanceof ApiError && error.status >= 400 && error.status < 500 &&
      ![408, 425, 429].includes(error.status) && error.code !== 'INVALID_RESPONSE';
    return { status: 'error', message: getErrorMessage(error), uncertain: !rejected };
  }
  // A cache failure must never turn a successfully committed financial operation into a failed write.
  try {
    revalidatePath(retailBase(tenantId), 'layout');
    revalidatePath(`/tenants/${tenantId}/store/invoices`);
    revalidatePath(`/tenants/${tenantId}/treasury`, 'layout');
    revalidatePath(`/tenants/${tenantId}/inventory`, 'layout');
  } catch { /* The committed document is still the source of truth. */ }
  return { status: 'success', data };
}

export async function createRetailPurchaseAction(tenantId: string, input: RetailPurchaseInput): Promise<FinancialResult<Invoice>> {
  await requireRetailOperation(tenantId, 'createPurchase');
  const parsed = purchaseSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', uncertain: false, message: parsed.error.issues[0].message };
  // Do not reload mutable defaults here: replay must use the original FY, amounts and IDs even after a lost response.
  return post<Invoice>(tenantId, '/store/purchase-invoices', purchaseBody(parsed.data));
}
export async function createRetailVoucherAction(tenantId: string, kind: VoucherKind, input: RetailVoucherInput): Promise<FinancialResult<Voucher>> {
  if (!financialKind.safeParse(kind).success) return { status: 'error', uncertain: false, message: 'نوع قبض نامعتبر است.' };
  await requireRetailOperation(tenantId, kind === 'receipt' ? 'createReceipt' : 'createPayment');
  const parsed = voucherSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', uncertain: false, message: parsed.error.issues[0].message };
  if (!allowedVoucherMethods(kind, parsed.data)) return { status: 'error', uncertain: false, message: 'روش انتخابی برای این نوع قبض مجاز نیست.' };
  if (parsed.data.registerShiftId) {
    await requireRetailArea(tenantId, 'sales');
    // Capability check only. A closed shift must still allow replay of an already committed request.
    try {
      const capability = await apiAuthed<unknown>('/pos/cash-movement-shifts', { tenantId });
      if (!Array.isArray(capability)) throw new Error('unsupported shift cash API');
    } catch {
      return { status: 'error', uncertain: true, message: 'پشتیبانی سرور از ارتباط قبض و شیفت تأیید نشد. همین درخواست را پس از رفع مشکل پیگیری کنید.' };
    }
  }
  return post<Voucher>(tenantId, kind === 'receipt' ? '/treasury/receipts' : '/treasury/payments', voucherBody(parsed.data));
}
export async function searchRetailSuppliersAction(tenantId: string, q: string) {
  await requireRetailOperation(tenantId, 'createPurchase');
  const result = await listPartiesAction(tenantId, { type: 'buyer_seller', q: String(q).slice(0, 200), perPage: 20 });
  return result.status === 'error' ? result : { status: 'success' as const, data: result.data.items.filter((party) => party.is_active) };
}
export async function searchRetailPurchaseGoodsAction(tenantId: string, q: string) {
  await requireRetailOperation(tenantId, 'createPurchase');
  const result = await searchInvoiceGoodsAction('purchase', tenantId, String(q).slice(0, 200));
  return result.status === 'error' ? result : { status: 'success' as const, data: result.data.filter((item) => item.tracking_type === 'none') };
}
export async function searchRetailVoucherPartiesAction(tenantId: string, kind: VoucherKind, q: string) {
  if (!financialKind.safeParse(kind).success) return { status: 'error' as const, message: 'نوع قبض نامعتبر است.' };
  await requireRetailOperation(tenantId, kind === 'receipt' ? 'createReceipt' : 'createPayment');
  const result = await searchPartiesAction(tenantId, String(q).slice(0, 200));
  return result.status === 'error' ? result : { status: 'success' as const, data: result.data.filter((party) => party.is_active) };
}
