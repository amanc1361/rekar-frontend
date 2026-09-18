/**
 * Sales API
 */
import { apiFetch } from '@/lib/api';
import type {
  Customer, SalesDocument, SalesPayment, SalesSettings, CustomerBalance,
  SalesDocType, SalesDocStatus, PaymentMethod,
} from '@/types/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ── Customers ───────────────────────────────────────────────────

export async function listCustomersApi(args: AuthArgs, opts: {active?: boolean; type?: string; search?: string} = {}): Promise<Customer[]> {
  return apiFetch<Customer[]>('/sales/customers', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      active: opts.active ? 'true' : undefined,
      type: opts.type,
      search: opts.search,
    },
  });
}

export async function searchCustomersApi(args: AuthArgs, q: string): Promise<Customer[]> {
  return apiFetch<Customer[]>('/sales/customers/search', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: { q },
  });
}

export async function getCustomerApi(args: AuthArgs, id: string): Promise<Customer> {
  return apiFetch<Customer>(`/sales/customers/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export type CreateCustomerInput = {
  code: string;
  name: string;
  customer_type?: 'person' | 'company';
  phone?: string;
  email?: string;
  address?: string;
  postal_code?: string;
  city?: string;
  national_id?: string;
  tax_id?: string;
  economic_code?: string;
  credit_limit?: string;
  payment_terms_days?: number;
  receivable_account_id?: string | null;
  notes?: string;
};

export async function createCustomerApi(args: AuthArgs, input: CreateCustomerInput): Promise<Customer> {
  return apiFetch<Customer>('/sales/customers', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export type UpdateCustomerInput = Omit<CreateCustomerInput, 'code'> & { is_active: boolean };

export async function updateCustomerApi(args: AuthArgs, id: string, input: UpdateCustomerInput): Promise<Customer> {
  return apiFetch<Customer>(`/sales/customers/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteCustomerApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/sales/customers/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function customerBalanceApi(args: AuthArgs, id: string): Promise<CustomerBalance> {
  return apiFetch<CustomerBalance>(`/sales/customers/${id}/balance`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Sales Documents ─────────────────────────────────────────────

export type CreateSalesDocInput = {
  fiscal_year_id: string;
  document_type: SalesDocType;
  document_date: string;
  due_date?: string;
  customer_id: string;
  warehouse_id?: string | null;
  settlement_method?: 'credit' | 'cash' | 'card' | 'transfer';
  settlement_account_id?: string | null;
  /** تسویه‌ی ترکیبی — اگر پر باشد بر settlement_method اولویت دارد */
  settlement_lines?: Array<{
    method: 'cash' | 'card' | 'transfer';
    amount: string;
    cash_account_id?: string | null;
    reference?: string;
  }>;
  reference?: string;
  description?: string;
  parent_document_id?: string | null;
  overall_discount?: string;
  overall_discount_pct?: string;
  // Phase 1
  price_list_id?: string | null;
  doc_discount_type?: 'percentage' | 'fixed' | '';
  doc_discount_value?: string;
  coupon_code?: string;
  lines: Array<{
    product_id: string;
    quantity: string;
    unit_price: string;
    discount_pct?: string;
    discount_amount?: string;
    tax_rate?: string;
    description?: string;
    // Phase 1
    item_discount_type?: 'percentage' | 'fixed' | '';
    item_discount_value?: string;
    unit_name?: string;
    unit_quantity?: string;
    conversion_factor?: string;
    options_snapshot?: string;
    options_summary?: string;
  }>;
};

export async function listSalesDocsApi(args: AuthArgs, opts: {
  fiscal_year_id?: string;
  type?: SalesDocType;
  status?: SalesDocStatus;
  customer_id?: string;
  from_date?: string;
  to_date?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<SalesDocument[]> {
  return apiFetch<SalesDocument[]>('/sales/documents', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: opts as Record<string, string | number | undefined>,
  });
}

export async function getSalesDocApi(args: AuthArgs, id: string): Promise<SalesDocument> {
  return apiFetch<SalesDocument>(`/sales/documents/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createSalesDocApi(args: AuthArgs, input: CreateSalesDocInput): Promise<SalesDocument> {
  return apiFetch<SalesDocument>('/sales/documents', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateSalesDocApi(args: AuthArgs, id: string, input: CreateSalesDocInput): Promise<SalesDocument> {
  return apiFetch<SalesDocument>(`/sales/documents/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteSalesDocApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/sales/documents/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function confirmSalesDocApi(args: AuthArgs, id: string): Promise<SalesDocument> {
  return apiFetch<SalesDocument>(`/sales/documents/${id}/confirm`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function voidSalesDocApi(args: AuthArgs, id: string, reason?: string): Promise<void> {
  await apiFetch(`/sales/documents/${id}/void`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { reason: reason ?? '' },
  });
}

// ── Payments ────────────────────────────────────────────────────

export type CreatePaymentInput = {
  fiscal_year_id: string;
  payment_date: string;
  customer_id: string;
  sales_document_id?: string | null;
  allocations?: Array<{ sales_document_id: string; amount: string }>;
  method: PaymentMethod;
  amount: string;
  reference?: string;
  description?: string;
  cash_account_id?: string | null;
};

export async function listPaymentsApi(args: AuthArgs, opts: {
  fiscal_year_id?: string;
  customer_id?: string;
  sales_document_id?: string;
  method?: PaymentMethod;
  from_date?: string;
  to_date?: string;
} = {}): Promise<SalesPayment[]> {
  return apiFetch<SalesPayment[]>('/sales/payments', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: opts as Record<string, string | undefined>,
  });
}

export async function getPaymentApi(args: AuthArgs, id: string): Promise<SalesPayment> {
  return apiFetch<SalesPayment>(`/sales/payments/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createPaymentApi(args: AuthArgs, input: CreatePaymentInput): Promise<SalesPayment> {
  return apiFetch<SalesPayment>('/sales/payments', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function voidPaymentApi(args: AuthArgs, id: string, reason?: string): Promise<void> {
  await apiFetch(`/sales/payments/${id}/void`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { reason: reason ?? '' },
  });
}

// ── Settings ────────────────────────────────────────────────────

export type UpdateSalesSettingsInput = {
  default_warehouse_id?: string;
  default_receivable_account_id?: string;
  default_revenue_account_id?: string;
  default_tax_payable_account_id?: string;
  default_discount_account_id?: string;
  default_cash_account_id?: string;
  // Phase 3.1
  commission_expense_account_id?: string;
  commission_payable_account_id?: string;
  default_tax_rate?: string;
  auto_post_journal: boolean;
  auto_create_inventory_doc: boolean;
};

export async function getSalesSettingsApi(args: AuthArgs): Promise<SalesSettings> {
  return apiFetch<SalesSettings>('/sales/settings', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateSalesSettingsApi(args: AuthArgs, input: UpdateSalesSettingsInput): Promise<SalesSettings> {
  return apiFetch<SalesSettings>('/sales/settings', {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function convertToInvoiceApi(args: AuthArgs, id: string, warehouseId?: string | null): Promise<SalesDocument> {
  return apiFetch<SalesDocument>(`/sales/documents/${id}/convert-to-invoice`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    body: { warehouse_id: warehouseId ?? null },
  });
}

export async function duplicateSalesDocApi(args: AuthArgs, id: string): Promise<SalesDocument> {
  return apiFetch<SalesDocument>(`/sales/documents/${id}/duplicate`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Phase 2: Returns Workflow ──────────────────────────────────

export type ReturnableQuantity = {
  product_id: string;
  original_quantity: string;
  returned_quantity: string;
  returnable_quantity: string;
  unit_price: string;
};

export type CreateReturnRequest = {
  reason: string;
  lines: Array<{
    product_id: string;
    quantity: string;
  }>;
};

export async function getReturnableQuantitiesApi(
  args: AuthArgs, invoiceId: string,
): Promise<ReturnableQuantity[]> {
  return apiFetch<ReturnableQuantity[]>(
    `/sales/documents/${invoiceId}/returnable-quantities`,
    { accessToken: args.accessToken, tenantId: args.tenantId },
  );
}

export async function listReturnsForInvoiceApi(
  args: AuthArgs, invoiceId: string,
): Promise<SalesDocument[]> {
  return apiFetch<SalesDocument[]>(
    `/sales/documents/${invoiceId}/returns`,
    { accessToken: args.accessToken, tenantId: args.tenantId },
  );
}

export async function createReturnFromInvoiceApi(
  args: AuthArgs, invoiceId: string, req: CreateReturnRequest,
): Promise<SalesDocument> {
  return apiFetch<SalesDocument>(
    `/sales/documents/${invoiceId}/create-return`,
    {
      method: 'POST',
      accessToken: args.accessToken, tenantId: args.tenantId,
      body: req,
    },
  );
}

export async function paymentAllocationsApi(args: AuthArgs, paymentId: string): Promise<Array<{
  id: string; sales_document_id: string; amount: string; created_at: string;
}>> {
  return apiFetch(`/sales/payments/${paymentId}/allocations`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function customerStatementApi(args: AuthArgs, customerId: string, from?: string, to?: string) {
  return apiFetch<import('@/types/api').CustomerStatement>(`/sales/customers/${customerId}/statement`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { from, to },
  });
}
