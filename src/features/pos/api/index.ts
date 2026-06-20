import { apiFetch } from '@/lib/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ── Types ───────────────────────────────────────────────────────

export type POSDevice = {
  id: string;
  name: string;
  terminal_id: string;
  merchant_id: string;
  bank_name: string;
  bank_account_id: string;
  bank_account_name: string;
  receivable_account_id?: string | null;
  receivable_account_name: string;
  floating_sub_id?: string | null;
  floating_sub_name: string;
  is_active: boolean;
  notes: string;
  created_at: string;
};

export type CreateDeviceRequest = {
  name: string;
  terminal_id: string;
  merchant_id: string;
  bank_name: string;
  bank_account_id: string;
  receivable_account_id?: string | null;
  is_active: boolean;
  notes: string;
};

export type TxStatus = 'pending' | 'settled' | 'reversed' | 'cancelled';

export type POSTransaction = {
  id: string;
  fiscal_year_id: string;
  device_id: string;
  device_name: string;
  transaction_date: string;
  transaction_time: string;
  amount: string;
  currency_code: string;
  reference_number: string;
  terminal_ref: string;
  card_mask: string;
  status: TxStatus;
  related_invoice_id?: string | null;
  related_invoice_type: string;
  related_customer_id?: string | null;
  customer_name: string;
  journal_entry_id?: string | null;
  reversal_journal_entry_id?: string | null;
  settlement_id?: string | null;
  document_number: number;
  imported_from: 'manual' | 'file' | 'api';
  description: string;
  notes: string;
  created_at: string;
};

export type CreateTransactionRequest = {
  device_id: string;
  transaction_date: string;
  transaction_time?: string;
  amount: string;
  reference_number: string;
  terminal_ref: string;
  card_mask: string;
  related_invoice_id?: string | null;
  related_invoice_type?: string;
  related_customer_id?: string | null;
  description: string;
  notes: string;
};

export type ListTxFilters = {
  device_id?: string;
  status?: TxStatus;
  from?: string;
  to?: string;
  only_pending?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
};

export type ListTxResponse = {
  items: POSTransaction[];
  total: number;
};

export type SettlementStatus = 'matched' | 'disputed';

export type POSSettlement = {
  id: string;
  fiscal_year_id: string;
  settlement_date: string;
  device_id?: string | null;
  device_name: string;
  bank_account_id: string;
  bank_account_name: string;
  bank_transaction_id?: string | null;
  gross_amount: string;
  fee_amount: string;
  net_amount: string;
  journal_entry_id?: string | null;
  document_number: number;
  status: SettlementStatus;
  transaction_count: number;
  notes: string;
  created_at: string;
};

export type CreateSettlementRequest = {
  settlement_date: string;
  device_id?: string | null;
  bank_account_id: string;
  bank_transaction_id?: string | null;
  transaction_ids: string[];
  fee_amount: string;
  net_amount: string;
  notes: string;
};

export type SettlementItem = {
  settlement_id: string;
  transaction_id: string;
  amount: string;
};

export type POSSettings = {
  receivable_account_id?: string | null;
  fee_account_id?: string | null;
  revenue_account_id?: string | null;
};

export type POSStats = {
  total_devices: number;
  active_devices: number;
  pending_transactions: number;
  pending_amount: string;
  todays_transactions: number;
  todays_amount: string;
  month_transactions: number;
  month_amount: string;
  oldest_pending_days: number;
};

export type DailySummary = {
  device_id: string;
  device_name: string;
  transaction_date: string;
  transaction_count: number;
  total_amount: string;
  pending_amount: string;
  settled_amount: string;
  reversed_amount: string;
  cancelled_amount: string;
};

export type CSVImportResponse = {
  batch_id: string;
  total_rows: number;
  imported: number;
  skipped: number;
  failed: number;
  errors: string[];
};

// ── Devices ─────────────────────────────────────────────────────

export async function listDevicesApi(args: AuthArgs, onlyActive?: boolean): Promise<POSDevice[]> {
  return apiFetch<POSDevice[]>('/treasury/pos/devices', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: onlyActive ? { only_active: 'true' } : undefined,
  });
}

export async function getDeviceApi(args: AuthArgs, id: string): Promise<POSDevice> {
  return apiFetch<POSDevice>(`/treasury/pos/devices/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createDeviceApi(args: AuthArgs, req: CreateDeviceRequest): Promise<POSDevice> {
  return apiFetch<POSDevice>('/treasury/pos/devices', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateDeviceApi(args: AuthArgs, id: string, req: CreateDeviceRequest): Promise<POSDevice> {
  return apiFetch<POSDevice>(`/treasury/pos/devices/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteDeviceApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/treasury/pos/devices/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Transactions ────────────────────────────────────────────────

export async function listTransactionsApi(args: AuthArgs, filters?: ListTxFilters): Promise<ListTxResponse> {
  return apiFetch<ListTxResponse>('/treasury/pos/transactions', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: filters as any,
  });
}

export async function getTransactionApi(args: AuthArgs, id: string): Promise<POSTransaction> {
  return apiFetch<POSTransaction>(`/treasury/pos/transactions/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createTransactionApi(args: AuthArgs, req: CreateTransactionRequest): Promise<POSTransaction> {
  return apiFetch<POSTransaction>('/treasury/pos/transactions', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateTransactionApi(args: AuthArgs, id: string, req: CreateTransactionRequest): Promise<POSTransaction> {
  return apiFetch<POSTransaction>(`/treasury/pos/transactions/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteTransactionApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/treasury/pos/transactions/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function reverseTransactionApi(args: AuthArgs, id: string, reason: string, eventDate: string): Promise<POSTransaction> {
  return apiFetch<POSTransaction>(`/treasury/pos/transactions/${id}/reverse`, {
    method: 'POST',
    body: { reason, event_date: eventDate },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Settlements ─────────────────────────────────────────────────

export type ListSettlementsFilters = {
  device_id?: string;
  bank_account_id?: string;
  from?: string;
  to?: string;
  limit?: number;
};

export type ListSettlementsResponse = {
  items: POSSettlement[];
  total: number;
};

export async function listSettlementsApi(args: AuthArgs, filters?: ListSettlementsFilters): Promise<ListSettlementsResponse> {
  return apiFetch<ListSettlementsResponse>('/treasury/pos/settlements', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: filters as any,
  });
}

export async function getSettlementApi(args: AuthArgs, id: string): Promise<POSSettlement> {
  return apiFetch<POSSettlement>(`/treasury/pos/settlements/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listSettlementItemsApi(args: AuthArgs, id: string): Promise<SettlementItem[]> {
  return apiFetch<SettlementItem[]>(`/treasury/pos/settlements/${id}/items`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createSettlementApi(args: AuthArgs, req: CreateSettlementRequest): Promise<POSSettlement> {
  return apiFetch<POSSettlement>('/treasury/pos/settlements', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteSettlementApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/treasury/pos/settlements/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Settings & Stats ────────────────────────────────────────────

export async function getSettingsApi(args: AuthArgs): Promise<POSSettings> {
  return apiFetch<POSSettings>('/treasury/pos/settings', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateSettingsApi(args: AuthArgs, req: POSSettings): Promise<POSSettings> {
  return apiFetch<POSSettings>('/treasury/pos/settings', {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getStatsApi(args: AuthArgs): Promise<POSStats> {
  return apiFetch<POSStats>('/treasury/pos/stats', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getDailySummaryApi(args: AuthArgs, from?: string, to?: string): Promise<DailySummary[]> {
  return apiFetch<DailySummary[]>('/treasury/pos/daily-summary', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { from, to } as any,
  });
}
