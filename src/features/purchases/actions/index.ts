'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import type {
  Supplier, PurchaseDocument, PurchasePayment, PurchasesSettings,
  CreateSupplierInput, UpdateSupplierInput,
  CreatePurchaseDocInput, CreatePurchasePaymentInput,
} from '@/types/api';
import {
  listSuppliersApi, searchSuppliersApi, getSupplierApi, getSupplierBalanceApi,
  listSupplierOutstandingApi, type OutstandingPurchaseInvoice,
  createSupplierApi, updateSupplierApi, deleteSupplierApi,
  listPurchaseDocsApi, getPurchaseDocApi, createPurchaseDocApi,
  updatePurchaseDocApi, deletePurchaseDocApi, confirmPurchaseDocApi,
  voidPurchaseDocApi, duplicatePurchaseDocApi, convertOrderToInvoiceApi,
  listPurchasePaymentsApi, getPurchasePaymentApi,
  createPurchasePaymentApi, voidPurchasePaymentApi,
  getPurchasesSettingsApi, updatePurchasesSettingsApi,
  type ListDocsOpts,
  purchasesByPeriodApi, type PurchasesByPeriodRow,
  topSuppliersApi, type TopSupplierRow,
  topPurchasedProductsApi, type TopPurchasedProductRow,
  payablesAgingApi, type PayablesAgingRow,
  purchasesSummaryApi, type PurchasesSummary,
  supplierStatementApi, type SupplierStatement,
} from '../api';

export type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

async function authArgs(tenantId: string) {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;
  return { accessToken, tenantId };
}

// ── Suppliers ────────────────────────────────────────────────────

export async function listSuppliersAction(
  tenantId: string,
  opts: { search?: string; is_active?: boolean; page?: number; per_page?: number } = {}
): Promise<ActionResult<Supplier[]> & { meta?: { page: number; per_page: number; total: number } }> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const { data, meta } = await listSuppliersApi(args, opts);
    return { status: 'success', data, meta };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function searchSuppliersAction(
  tenantId: string, q: string
): Promise<ActionResult<Supplier[]>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await searchSuppliersApi(args, q);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function getSupplierAction(
  tenantId: string, id: string
): Promise<ActionResult<Supplier>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getSupplierApi(args, id);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function getSupplierBalanceAction(
  tenantId: string, id: string
): Promise<ActionResult<{ balance: string }>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getSupplierBalanceApi(args, id);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function listSupplierOutstandingAction(
  tenantId: string, supplierId: string
): Promise<ActionResult<OutstandingPurchaseInvoice[]>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listSupplierOutstandingApi(args, supplierId);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function createSupplierAction(
  tenantId: string, input: CreateSupplierInput
): Promise<ActionResult<Supplier>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createSupplierApi(args, input);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function updateSupplierAction(
  tenantId: string, id: string, input: UpdateSupplierInput
): Promise<ActionResult<Supplier>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateSupplierApi(args, id, input);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function deleteSupplierAction(
  tenantId: string, id: string
): Promise<ActionResult<null>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteSupplierApi(args, id);
    return { status: 'success', data: null };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

// ── Documents ────────────────────────────────────────────────────

export async function listPurchaseDocsAction(
  tenantId: string, opts: ListDocsOpts = {}
): Promise<ActionResult<PurchaseDocument[]> & { meta?: { page: number; per_page: number; total: number } }> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const { data, meta } = await listPurchaseDocsApi(args, opts);
    return { status: 'success', data, meta };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function getPurchaseDocAction(
  tenantId: string, id: string
): Promise<ActionResult<PurchaseDocument>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getPurchaseDocApi(args, id);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function createPurchaseDocAction(
  tenantId: string, input: CreatePurchaseDocInput
): Promise<ActionResult<PurchaseDocument>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createPurchaseDocApi(args, input);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function updatePurchaseDocAction(
  tenantId: string, id: string, input: CreatePurchaseDocInput
): Promise<ActionResult<PurchaseDocument>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updatePurchaseDocApi(args, id, input);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function deletePurchaseDocAction(
  tenantId: string, id: string
): Promise<ActionResult<null>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deletePurchaseDocApi(args, id);
    return { status: 'success', data: null };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function confirmPurchaseDocAction(
  tenantId: string, id: string
): Promise<ActionResult<PurchaseDocument>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await confirmPurchaseDocApi(args, id);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function voidPurchaseDocAction(
  tenantId: string, id: string, reason: string
): Promise<ActionResult<null>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await voidPurchaseDocApi(args, id, reason);
    return { status: 'success', data: null };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function duplicatePurchaseDocAction(
  tenantId: string, id: string
): Promise<ActionResult<PurchaseDocument>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await duplicatePurchaseDocApi(args, id);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function convertOrderToInvoiceAction(
  tenantId: string, id: string
): Promise<ActionResult<PurchaseDocument>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await convertOrderToInvoiceApi(args, id);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

// ── Payments ─────────────────────────────────────────────────────

export async function listPurchasePaymentsAction(
  tenantId: string,
  opts: { supplier_id?: string; fiscal_year_id?: string; from_date?: string; to_date?: string } = {}
): Promise<ActionResult<PurchasePayment[]>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listPurchasePaymentsApi(args, opts);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function getPurchasePaymentAction(
  tenantId: string, id: string
): Promise<ActionResult<PurchasePayment>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getPurchasePaymentApi(args, id);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function createPurchasePaymentAction(
  tenantId: string, input: CreatePurchasePaymentInput
): Promise<ActionResult<PurchasePayment>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createPurchasePaymentApi(args, input);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function voidPurchasePaymentAction(
  tenantId: string, id: string, reason: string
): Promise<ActionResult<null>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await voidPurchasePaymentApi(args, id, reason);
    return { status: 'success', data: null };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

// ── Settings ─────────────────────────────────────────────────────

export async function getPurchasesSettingsAction(
  tenantId: string
): Promise<ActionResult<PurchasesSettings>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getPurchasesSettingsApi(args);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function updatePurchasesSettingsAction(
  tenantId: string, input: Partial<PurchasesSettings>
): Promise<ActionResult<PurchasesSettings>> {
  const args = await authArgs(tenantId);
  if (!args) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updatePurchasesSettingsApi(args, input);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

// ── Reports ──────────────────────────────────────────────────────

export async function purchasesByPeriodAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; from?: string; to?: string } = {}
): Promise<ActionResult<PurchasesByPeriodRow[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await purchasesByPeriodApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function topSuppliersAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<ActionResult<TopSupplierRow[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await topSuppliersApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function topPurchasedProductsAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<ActionResult<TopPurchasedProductRow[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await topPurchasedProductsApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function payablesAgingAction(
  tenantId: string,
  opts: { as_of?: string } = {}
): Promise<ActionResult<PayablesAgingRow[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await payablesAgingApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function purchasesSummaryAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; as_of?: string } = {}
): Promise<ActionResult<PurchasesSummary>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await purchasesSummaryApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function supplierStatementAction(
  tenantId: string,
  supplierId: string,
  opts: { from?: string; to?: string } = {}
): Promise<ActionResult<SupplierStatement>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await supplierStatementApi({ accessToken, tenantId }, supplierId, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
