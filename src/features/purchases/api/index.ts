/**
 * Purchases API
 */
import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import type { PaginationMeta } from '@/lib/api';
import type {
  Supplier, PurchaseDocument, PurchasePayment, PurchasesSettings,
  CreateSupplierInput, UpdateSupplierInput,
  CreatePurchaseDocInput, CreatePurchasePaymentInput,
  PurchaseDocType, PurchaseDocStatus,
} from '@/types/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ── Suppliers ────────────────────────────────────────────────────

export async function listSuppliersApi(
  args: AuthArgs,
  opts: { search?: string; is_active?: boolean; page?: number; per_page?: number } = {}
): Promise<{ data: Supplier[]; meta?: PaginationMeta }> {
  return apiFetchWithMeta<Supplier[]>('/purchases/suppliers', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      search: opts.search,
      is_active: opts.is_active !== undefined ? String(opts.is_active) : undefined,
      page: opts.page, per_page: opts.per_page,
    },
  });
}

export async function searchSuppliersApi(args: AuthArgs, q: string): Promise<Supplier[]> {
  return apiFetch<Supplier[]>('/purchases/suppliers/search', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: { q },
  });
}

export async function getSupplierApi(args: AuthArgs, id: string): Promise<Supplier> {
  return apiFetch<Supplier>(`/purchases/suppliers/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getSupplierBalanceApi(args: AuthArgs, id: string): Promise<{ balance: string }> {
  return apiFetch<{ balance: string }>(`/purchases/suppliers/${id}/balance`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export type OutstandingPurchaseInvoice = {
  id: string;
  document_number: number;
  document_date: string;
  total_amount: string;
  paid_amount: string;
  remaining: string;
};

export async function listSupplierOutstandingApi(args: AuthArgs, id: string): Promise<OutstandingPurchaseInvoice[]> {
  return apiFetch<OutstandingPurchaseInvoice[]>(`/purchases/suppliers/${id}/outstanding-invoices`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createSupplierApi(args: AuthArgs, input: CreateSupplierInput): Promise<Supplier> {
  return apiFetch<Supplier>('/purchases/suppliers', {
    method: 'POST', body: input,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateSupplierApi(args: AuthArgs, id: string, input: UpdateSupplierInput): Promise<Supplier> {
  return apiFetch<Supplier>(`/purchases/suppliers/${id}`, {
    method: 'PUT', body: input,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteSupplierApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/purchases/suppliers/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Purchase Documents ───────────────────────────────────────────

export type ListDocsOpts = {
  fiscal_year_id?: string;
  type?: PurchaseDocType;
  status?: PurchaseDocStatus;
  supplier_id?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
  page?: number;
  per_page?: number;
};

export async function listPurchaseDocsApi(args: AuthArgs, opts: ListDocsOpts = {}): Promise<{ data: PurchaseDocument[]; meta?: PaginationMeta }> {
  return apiFetchWithMeta<PurchaseDocument[]>('/purchases/documents', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}

export async function getPurchaseDocApi(args: AuthArgs, id: string): Promise<PurchaseDocument> {
  return apiFetch<PurchaseDocument>(`/purchases/documents/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createPurchaseDocApi(args: AuthArgs, input: CreatePurchaseDocInput): Promise<PurchaseDocument> {
  return apiFetch<PurchaseDocument>('/purchases/documents', {
    method: 'POST', body: input,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updatePurchaseDocApi(args: AuthArgs, id: string, input: CreatePurchaseDocInput): Promise<PurchaseDocument> {
  return apiFetch<PurchaseDocument>(`/purchases/documents/${id}`, {
    method: 'PUT', body: input,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deletePurchaseDocApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/purchases/documents/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function confirmPurchaseDocApi(args: AuthArgs, id: string): Promise<PurchaseDocument> {
  return apiFetch<PurchaseDocument>(`/purchases/documents/${id}/confirm`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function voidPurchaseDocApi(args: AuthArgs, id: string, reason: string): Promise<void> {
  return apiFetch<void>(`/purchases/documents/${id}/void`, {
    method: 'POST', body: { reason },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function duplicatePurchaseDocApi(args: AuthArgs, id: string): Promise<PurchaseDocument> {
  return apiFetch<PurchaseDocument>(`/purchases/documents/${id}/duplicate`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function convertOrderToInvoiceApi(args: AuthArgs, id: string): Promise<PurchaseDocument> {
  return apiFetch<PurchaseDocument>(`/purchases/documents/${id}/convert-to-invoice`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Payments ─────────────────────────────────────────────────────

export async function listPurchasePaymentsApi(
  args: AuthArgs,
  opts: { supplier_id?: string; fiscal_year_id?: string; from_date?: string; to_date?: string } = {}
): Promise<PurchasePayment[]> {
  return apiFetch<PurchasePayment[]>('/purchases/payments', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}

export async function getPurchasePaymentApi(args: AuthArgs, id: string): Promise<PurchasePayment> {
  return apiFetch<PurchasePayment>(`/purchases/payments/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createPurchasePaymentApi(args: AuthArgs, input: CreatePurchasePaymentInput): Promise<PurchasePayment> {
  return apiFetch<PurchasePayment>('/purchases/payments', {
    method: 'POST', body: input,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function voidPurchasePaymentApi(args: AuthArgs, id: string, reason: string): Promise<void> {
  return apiFetch<void>(`/purchases/payments/${id}/void`, {
    method: 'POST', body: { reason },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Settings ─────────────────────────────────────────────────────

export async function getPurchasesSettingsApi(args: AuthArgs): Promise<PurchasesSettings> {
  return apiFetch<PurchasesSettings>('/purchases/settings', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updatePurchasesSettingsApi(args: AuthArgs, input: Partial<PurchasesSettings>): Promise<PurchasesSettings> {
  return apiFetch<PurchasesSettings>('/purchases/settings', {
    method: 'PUT', body: input,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Reports ──────────────────────────────────────────────────────

export type PurchasesByPeriodRow = {
  period: string;
  invoice_count: number;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  paid_amount: string;
  balance: string;
};

export async function purchasesByPeriodApi(
  args: AuthArgs,
  opts: { fiscal_year_id?: string; from?: string; to?: string } = {}
): Promise<PurchasesByPeriodRow[]> {
  return apiFetch<PurchasesByPeriodRow[]>('/purchases/reports/by-period', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}

export type TopSupplierRow = {
  supplier_id: string;
  supplier_code: string;
  supplier_name: string;
  invoice_count: number;
  total_amount: string;
  paid_amount: string;
  balance: string;
};

export async function topSuppliersApi(
  args: AuthArgs,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<TopSupplierRow[]> {
  return apiFetch<TopSupplierRow[]>('/purchases/reports/top-suppliers', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      fiscal_year_id: opts.fiscal_year_id,
      limit: opts.limit !== undefined ? String(opts.limit) : undefined,
    },
  });
}

export type TopPurchasedProductRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  quantity: string;
  total_amount: string;
};

export async function topPurchasedProductsApi(
  args: AuthArgs,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<TopPurchasedProductRow[]> {
  return apiFetch<TopPurchasedProductRow[]>('/purchases/reports/top-products', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      fiscal_year_id: opts.fiscal_year_id,
      limit: opts.limit !== undefined ? String(opts.limit) : undefined,
    },
  });
}

export type PayablesAgingRow = {
  supplier_id: string;
  supplier_code: string;
  supplier_name: string;
  current: string;
  d_30: string;
  d_60: string;
  d_90: string;
  over_90: string;
  total: string;
};

export async function payablesAgingApi(
  args: AuthArgs,
  opts: { as_of?: string } = {}
): Promise<PayablesAgingRow[]> {
  return apiFetch<PayablesAgingRow[]>('/purchases/reports/aging', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}

export type PurchasesSummary = {
  invoice_count: number;
  total_purchases: string;
  total_payable: string;
  total_paid: string;
  return_count: number;
  total_returns: string;
  order_count: number;
  top_supplier_name: string;
  top_supplier_amount: string;
  as_of_date: string;
};

export async function purchasesSummaryApi(
  args: AuthArgs,
  opts: { fiscal_year_id?: string; as_of?: string } = {}
): Promise<PurchasesSummary> {
  return apiFetch<PurchasesSummary>('/purchases/reports/summary', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}

// ── Supplier Statement ───────────────────────────────────────────

export type SupplierStatementEntry = {
  date: string;
  entry_type: string;
  document_id: string;
  document_num: number;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

export type SupplierStatement = {
  supplier_id: string;
  supplier_name: string;
  supplier_code: string;
  from_date: string;
  to_date: string;
  opening_balance: string;
  total_debit: string;
  total_credit: string;
  closing_balance: string;
  entries: SupplierStatementEntry[];
};

export async function supplierStatementApi(
  args: AuthArgs,
  supplierId: string,
  opts: { from?: string; to?: string } = {}
): Promise<SupplierStatement> {
  return apiFetch<SupplierStatement>(`/purchases/suppliers/${supplierId}/statement`, {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}
