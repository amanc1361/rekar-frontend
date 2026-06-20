// Visitor PWA — API calls (client-side)
import { visitorFetch } from '../lib/client';
import type {
  AgentCredential, VisitorLoginResponse,
  Customer, SalesDocument,
} from '@/types/api';

// ════════════════════════════════════════════════════════════════
// Auth
// ════════════════════════════════════════════════════════════════

export async function visitorLogin(
  username: string, password: string,
): Promise<VisitorLoginResponse> {
  return visitorFetch<VisitorLoginResponse>('/visitor/auth/login', {
    method: 'POST',
    body: { username, password },
    noAuth: true,
  });
}

export async function visitorMe(): Promise<AgentCredential> {
  return visitorFetch<AgentCredential>('/visitor/me');
}

export async function visitorLogout(): Promise<void> {
  return visitorFetch<void>('/visitor/logout', { method: 'POST' });
}

// ════════════════════════════════════════════════════════════════
// Customers (visitor scope)
// ════════════════════════════════════════════════════════════════

export async function visitorListCustomers(opts: {
  q?: string;
  limit?: number;
} = {}): Promise<Customer[]> {
  return visitorFetch<Customer[]>('/visitor/portal/customers', {
    query: { q: opts.q, limit: opts.limit },
  });
}

export async function visitorGetCustomer(id: string): Promise<Customer> {
  return visitorFetch<Customer>(`/visitor/portal/customers/${id}`);
}

export type VisitorCreateCustomerInput = {
  code?: string;
  name: string;
  national_id?: string;
  economic_id?: string;
  phone?: string;
  email?: string;
  address?: string;
  postal_code?: string;
  notes?: string;
};

export async function visitorCreateCustomer(
  input: VisitorCreateCustomerInput,
): Promise<Customer> {
  return visitorFetch<Customer>('/visitor/portal/customers', {
    method: 'POST',
    body: input,
  });
}

// ════════════════════════════════════════════════════════════════
// Sales Documents (visitor scope)
// ════════════════════════════════════════════════════════════════

export type VisitorCreateDocInput = {
  fiscal_year_id: string;
  document_type: 'quote' | 'invoice';
  document_date: string; // YYYY-MM-DD
  due_date?: string;
  customer_id: string;
  warehouse_id?: string | null;
  reference?: string;
  description?: string;
  lines: Array<{
    product_id: string;
    quantity: string;
    unit_price: string;
    discount_pct?: string;
    tax_rate?: string;
    description?: string;
  }>;
};

export async function visitorCreateDocument(
  input: VisitorCreateDocInput,
): Promise<SalesDocument> {
  return visitorFetch<SalesDocument>('/visitor/portal/documents', {
    method: 'POST',
    body: input,
  });
}

export async function visitorListMyDocuments(opts: {
  type?: 'quote' | 'invoice';
  limit?: number;
} = {}): Promise<SalesDocument[]> {
  return visitorFetch<SalesDocument[]>('/visitor/portal/documents', {
    query: { type: opts.type, limit: opts.limit },
  });
}

export async function visitorGetDocument(id: string): Promise<SalesDocument> {
  return visitorFetch<SalesDocument>(`/visitor/portal/documents/${id}`);
}

// ════════════════════════════════════════════════════════════════
// Products (visitor scope — Phase 4.2)
// ════════════════════════════════════════════════════════════════

// VisitorProduct — minimal product representation for PWA
// (مطابق ProductDTO در backend)
export type VisitorProduct = {
  id: string;
  code: string;
  name: string;
  base_unit: string;
  tax_rate: string;
  image_url: string;
  category_id: string | null;
  is_active: boolean;
};

export async function visitorListProducts(opts: {
  q?: string;
  limit?: number;
} = {}): Promise<VisitorProduct[]> {
  return visitorFetch<VisitorProduct[]>('/visitor/portal/products', {
    query: { q: opts.q, limit: opts.limit },
  });
}

export async function visitorGetProduct(id: string): Promise<VisitorProduct> {
  return visitorFetch<VisitorProduct>(`/visitor/portal/products/${id}`);
}

// ════════════════════════════════════════════════════════════════
// Fiscal Years (for new doc form)
// ════════════════════════════════════════════════════════════════
// Note: visitor از همان endpoint عمومی استفاده می‌کند
// (fiscal year list یک fetch ساده است که tenant از token خوانده می‌شود)

import type { FiscalYearAccounting } from '@/types/api';

export async function visitorListFiscalYears(): Promise<FiscalYearAccounting[]> {
  return visitorFetch<FiscalYearAccounting[]>('/accounting/fiscal-years');
}

// ════════════════════════════════════════════════════════════════
// Visits (Phase 4.3: GPS tracking)
// ════════════════════════════════════════════════════════════════

export type VisitOutcome =
  | 'order_placed'
  | 'no_order'
  | 'not_present'
  | 'rescheduled'
  | 'cancelled';

export type VisitorVisit = {
  id: string;
  customer_id: string;
  customer_name: string;
  visit_date: string;
  visit_time: string | null;
  duration_minutes: number | null;
  outcome: VisitOutcome;
  related_sales_doc_id: string | null;
  notes: string;
  location_address: string;
  latitude: string | null;
  longitude: string | null;
  accuracy_meters: number | null;
  location_recorded_at: string | null;
  created_at: string;
};

export type VisitorCreateVisitInput = {
  customer_id: string;
  visit_date?: string; // YYYY-MM-DD، default امروز
  visit_time?: string; // HH:MM
  duration_minutes?: number;
  outcome: VisitOutcome;
  related_sales_doc_id?: string | null;
  notes?: string;
  location_address?: string;
  latitude?: string;
  longitude?: string;
  accuracy_meters?: number;
};

export async function visitorCreateVisit(
  input: VisitorCreateVisitInput,
): Promise<VisitorVisit> {
  return visitorFetch<VisitorVisit>('/visitor/portal/visits', {
    method: 'POST',
    body: input,
  });
}

export async function visitorListMyVisits(opts: {
  from?: string;
  to?: string;
  limit?: number;
} = {}): Promise<VisitorVisit[]> {
  return visitorFetch<VisitorVisit[]>('/visitor/portal/visits', {
    query: { from: opts.from, to: opts.to, limit: opts.limit },
  });
}

// ════════════════════════════════════════════════════════════════
// Customer location update
// ════════════════════════════════════════════════════════════════

export async function visitorUpdateCustomerLocation(
  customerId: string,
  latitude: string,
  longitude: string,
): Promise<void> {
  return visitorFetch<void>(`/visitor/portal/customers/${customerId}/location`, {
    method: 'PUT',
    body: { latitude, longitude },
  });
}

// ════════════════════════════════════════════════════════════════
// Phase 4.5: Document Signature
// ════════════════════════════════════════════════════════════════

export async function visitorSetDocumentSignature(
  documentId: string,
  signatureDataURL: string,
): Promise<void> {
  return visitorFetch<void>(`/visitor/portal/documents/${documentId}/signature`, {
    method: 'PUT',
    body: { signature_data_url: signatureDataURL },
  });
}
