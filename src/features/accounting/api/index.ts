/**
 * Accounting API — توابع fetch خام برای ماژول حسابداری
 * این توابع از Server Actions صدا زده می‌شوند
 */
import { apiFetch } from '@/lib/api';
import type {
  LedgerAccount, AccountTreeNode, DimensionType, FloatingSub,
  JournalEntry, FiscalYearAccounting, AccountType,
} from '@/types/api';

// ── Common ───────────────────────────────────────────────────────

type AuthArgs = { accessToken: string; tenantId: string };

// ── Chart of Accounts ────────────────────────────────────────────

export async function listAccountsApi(
  args: AuthArgs,
  filter: {
    q?: string;
    account_type?: AccountType;
    postable?: boolean;
    active?: boolean;
    parent_id?: string;
  } = {}
): Promise<LedgerAccount[]> {
  return apiFetch<LedgerAccount[]>('/accounting/accounts', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      q: filter.q,
      account_type: filter.account_type,
      postable: filter.postable !== undefined ? String(filter.postable) : undefined,
      active: filter.active !== undefined ? String(filter.active) : undefined,
      parent_id: filter.parent_id,
    },
  });
}

export async function getAccountTreeApi(args: AuthArgs): Promise<AccountTreeNode[]> {
  return apiFetch<AccountTreeNode[]>('/accounting/accounts/tree', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function getAccountApi(
  args: AuthArgs,
  id: string
): Promise<LedgerAccount> {
  return apiFetch<LedgerAccount>(`/accounting/accounts/${id}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function searchAccountsApi(
  args: AuthArgs,
  query: string,
  postableOnly = false,
  limit = 20
): Promise<LedgerAccount[]> {
  return apiFetch<LedgerAccount[]>('/accounting/accounts/search', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      q: query,
      postable_only: String(postableOnly),
      limit,
    },
  });
}

export async function createAccountApi(
  args: AuthArgs,
  input: {
    parent_id?: string | null;
    code: string;
    name: string;
    description?: string;
    account_type: AccountType;
    nature?: 'debit' | 'credit';
    is_postable: boolean;
    required_dimensions?: string[];
    allowed_dimensions?: string[];
    currency_code?: string;
  }
): Promise<LedgerAccount> {
  return apiFetch<LedgerAccount>('/accounting/accounts', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function updateAccountApi(
  args: AuthArgs,
  id: string,
  input: {
    name?: string;
    description?: string;
    is_active: boolean;
    required_dimensions?: string[];
    allowed_dimensions?: string[];
  }
): Promise<LedgerAccount> {
  return apiFetch<LedgerAccount>(`/accounting/accounts/${id}`, {
    method: 'PUT',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteAccountApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/accounting/accounts/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function seedDefaultAccountsApi(args: AuthArgs): Promise<{ message: string }> {
  return apiFetch<{ message: string }>('/accounting/accounts/seed-default', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

// ── Floating Subs ────────────────────────────────────────────────

export async function listDimensionTypesApi(args: AuthArgs): Promise<DimensionType[]> {
  return apiFetch<DimensionType[]>('/accounting/dimension-types', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function listFloatingSubsApi(
  args: AuthArgs,
  options: { dimension_type_id?: string; q?: string; page?: number; per_page?: number } = {}
): Promise<FloatingSub[]> {
  return apiFetch<FloatingSub[]>('/accounting/floating-subs', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      dimension_type_id: options.dimension_type_id,
      q: options.q,
      page: options.page,
      per_page: options.per_page,
    },
  });
}

export async function createFloatingSubApi(
  args: AuthArgs,
  input: {
    dimension_type_id: string;
    code?: string;
    name: string;
    description?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<FloatingSub> {
  return apiFetch<FloatingSub>('/accounting/floating-subs', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function updateFloatingSubApi(
  args: AuthArgs,
  id: string,
  input: {
    name?: string;
    description?: string;
    is_active: boolean;
    metadata?: Record<string, unknown>;
  }
): Promise<FloatingSub> {
  return apiFetch<FloatingSub>(`/accounting/floating-subs/${id}`, {
    method: 'PUT',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteFloatingSubApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/accounting/floating-subs/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function nextFloatingSubCodeApi(
  args: AuthArgs,
  options: { dimension_type_id: string }
): Promise<{ code: string }> {
  return apiFetch<{ code: string }>('/accounting/floating-subs/next-code', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      dimension_type_id: options.dimension_type_id,
    },
  });
}

// ── Floating Sub Groups ──────────────────────────────────────

export async function nextAccountCodeApi(
  args: AuthArgs,
  options: { parent_id?: string }
): Promise<{ code: string }> {
  return apiFetch<{ code: string }>('/accounting/accounts/next-code', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: { parent_id: options.parent_id },
  });
}

// ── Journal Entries ─────────────────────────────────────────────

export type JournalLineInput = {
  account_id: string;
  description?: string;
  debit: string;
  credit: string;
  currency_code?: string;
  fc_amount?: string;
  exchange_rate?: string;
  dimensions?: { dimension_type_id: string; floating_sub_id: string }[];
};

export type JournalCreateInput = {
  fiscal_year_id: string;
  entry_date: string;
  description: string;
  reference_number?: string;
  source?: 'manual' | 'auto' | 'copy' | 'reversal';
  source_ref?: string;
  lines: JournalLineInput[];
};

export async function listJournalsApi(
  args: AuthArgs,
  filter: {
    fiscal_year_id?: string;
    status?: string;
    source?: string;
    from?: string;
    to?: string;
    account_id?: string;
    q?: string;
    page?: number;
    per_page?: number;
  } = {}
): Promise<JournalEntry[]> {
  return apiFetch<JournalEntry[]>('/accounting/journal', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: filter.fiscal_year_id,
      status: filter.status,
      source: filter.source,
      from: filter.from,
      to: filter.to,
      account_id: filter.account_id,
      q: filter.q,
      page: filter.page,
      per_page: filter.per_page,
    },
  });
}

export async function getJournalApi(args: AuthArgs, id: string): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/journal/${id}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function createJournalApi(
  args: AuthArgs,
  input: JournalCreateInput
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>('/accounting/journal', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function updateJournalApi(
  args: AuthArgs,
  id: string,
  input: JournalCreateInput
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/journal/${id}`, {
    method: 'PUT',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteJournalApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/accounting/journal/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function promoteToTempApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/accounting/journal/${id}/promote-temp`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function postFinalApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/accounting/journal/${id}/post-final`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function downgradeToDraftApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/accounting/journal/${id}/downgrade-draft`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function voidJournalApi(args: AuthArgs, id: string, reason: string): Promise<void> {
  await apiFetch(`/accounting/journal/${id}/void`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: { reason },
  });
}

// ── Fiscal Year ──────────────────────────────────────────────────

export async function listFiscalYearsAccApi(args: AuthArgs): Promise<FiscalYearAccounting[]> {
  return apiFetch<FiscalYearAccounting[]>('/accounting/fiscal-years', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function getActiveFiscalYearApi(args: AuthArgs): Promise<FiscalYearAccounting | null> {
  return apiFetch<FiscalYearAccounting | null>('/accounting/fiscal-years/active', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function createFiscalYearAccApi(
  args: AuthArgs,
  input: { name: string; start_date: string; end_date: string }
): Promise<FiscalYearAccounting> {
  return apiFetch<FiscalYearAccounting>('/accounting/fiscal-years', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function updateFiscalYearAccApi(
  args: AuthArgs,
  id: string,
  input: { name: string; start_date: string; end_date: string }
): Promise<FiscalYearAccounting> {
  return apiFetch<FiscalYearAccounting>(`/accounting/fiscal-years/${id}`, {
    method: 'PUT',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteFiscalYearAccApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/accounting/fiscal-years/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}


export async function getFiscalYearApi(args: AuthArgs, id: string): Promise<FiscalYearAccounting> {
  return apiFetch<FiscalYearAccounting>(`/accounting/fiscal-years/${id}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function closeFiscalYearApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/accounting/fiscal-years/${id}/close`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function reopenFiscalYearApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/accounting/fiscal-years/${id}/reopen`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}


// ════════════════════════════════════════════════════════════
// Phase 2 API
// ════════════════════════════════════════════════════════════

import type {
  EntryTemplate, RecurringEntry, AggregateResult, RunDueResponse,
} from '@/types/api';

// ── Copy / Reverse ────────────────────────────────────────────────

export async function copyJournalApi(
  args: AuthArgs,
  id: string,
  input: {
    target_fiscal_year_id: string;
    new_entry_date: string;
    new_description?: string;
    copy_reference?: boolean;
  }
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/journal/${id}/copy`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function reverseJournalApi(
  args: AuthArgs,
  id: string,
  input: {
    reversal_date: string;
    reason: string;
  }
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/journal/${id}/reverse`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

// ── Templates ─────────────────────────────────────────────────────

export async function listTemplatesApi(
  args: AuthArgs,
  activeOnly = false
): Promise<EntryTemplate[]> {
  return apiFetch<EntryTemplate[]>('/accounting/templates', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: { active_only: activeOnly ? 'true' : undefined },
  });
}

export async function getTemplateApi(args: AuthArgs, id: string): Promise<EntryTemplate> {
  return apiFetch<EntryTemplate>(`/accounting/templates/${id}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export type CreateTemplateInput = {
  name: string;
  description?: string;
  template_data: Array<{
    account_code: string;
    side: 'debit' | 'credit';
    amount_expr: string;
    description_expr?: string;
    dimension_defaults?: Array<{
      dimension_type_code: string;
      floating_sub_code?: string;
    }>;
  }>;
  variables?: Array<{
    key: string;
    label: string;
    type: 'number' | 'text' | 'date';
    required: boolean;
    default?: string;
  }>;
};

export async function createTemplateApi(
  args: AuthArgs,
  input: CreateTemplateInput
): Promise<EntryTemplate> {
  return apiFetch<EntryTemplate>('/accounting/templates', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteTemplateApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/accounting/templates/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function expandTemplateApi(
  args: AuthArgs,
  id: string,
  input: {
    fiscal_year_id: string;
    entry_date: string;
    description?: string;
    variable_values?: Record<string, string>;
  }
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/templates/${id}/expand`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

// ── Recurring ─────────────────────────────────────────────────────

export async function listRecurringApi(
  args: AuthArgs,
  activeOnly = false
): Promise<RecurringEntry[]> {
  return apiFetch<RecurringEntry[]>('/accounting/recurring', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: { active_only: activeOnly ? 'true' : undefined },
  });
}

export async function createRecurringApi(
  args: AuthArgs,
  input: {
    template_id: string;
    name: string;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    day_of_month?: number;
    day_of_week?: number;
    start_date: string;
    end_date?: string;
    variable_values?: Record<string, string>;
  }
): Promise<RecurringEntry> {
  return apiFetch<RecurringEntry>('/accounting/recurring', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteRecurringApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/accounting/recurring/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function runDueRecurringApi(args: AuthArgs): Promise<RunDueResponse> {
  return apiFetch<RunDueResponse>('/accounting/recurring/run-due', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

// ── Aggregation ───────────────────────────────────────────────────

export async function aggregateEntriesApi(
  args: AuthArgs,
  input: {
    fiscal_year_id: string;
    from_date: string;
    to_date: string;
    period: 'daily' | 'weekly' | 'monthly';
    description: string;
    only_account_id?: string;
  }
): Promise<AggregateResult> {
  return apiFetch<AggregateResult>('/accounting/aggregations', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}


// ════════════════════════════════════════════════════════════
// Phase 3 — Reports API
// ════════════════════════════════════════════════════════════

import type {
  TrialBalanceReport, GLReport, SLReport, JLRow,
  BalanceSheetReport, PnLReport, AccountBrowseNode,
} from '@/types/api';

type ReportFilter = {
  fiscal_year_id: string;
  from_date?: string;
  to_date?: string;
  include_non_final?: boolean;
};

export async function trialBalanceApi(
  args: AuthArgs,
  filter: ReportFilter
): Promise<TrialBalanceReport> {
  return apiFetch<TrialBalanceReport>('/accounting/reports/trial-balance', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: filter.fiscal_year_id,
      from_date: filter.from_date,
      to_date: filter.to_date,
      include_non_final: filter.include_non_final ? 'true' : undefined,
    },
  });
}

export async function generalLedgerApi(
  args: AuthArgs,
  accountId: string,
  filter: ReportFilter
): Promise<GLReport> {
  return apiFetch<GLReport>(`/accounting/reports/general-ledger/${accountId}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: filter.fiscal_year_id,
      from_date: filter.from_date,
      to_date: filter.to_date,
      include_non_final: filter.include_non_final ? 'true' : undefined,
    },
  });
}

export async function subsidiaryLedgerApi(
  args: AuthArgs,
  accountId: string,
  dimensionTypeId: string,
  filter: ReportFilter
): Promise<SLReport> {
  return apiFetch<SLReport>(
    `/accounting/reports/subsidiary-ledger/${accountId}/${dimensionTypeId}`,
    {
      accessToken: args.accessToken,
      tenantId: args.tenantId,
      query: {
        fiscal_year_id: filter.fiscal_year_id,
        from_date: filter.from_date,
        to_date: filter.to_date,
        include_non_final: filter.include_non_final ? 'true' : undefined,
      },
    }
  );
}

export async function journalLedgerApi(
  args: AuthArgs,
  filter: ReportFilter
): Promise<JLRow[]> {
  return apiFetch<JLRow[]>('/accounting/reports/journal-ledger', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: filter.fiscal_year_id,
      from_date: filter.from_date,
      to_date: filter.to_date,
      include_non_final: filter.include_non_final ? 'true' : undefined,
    },
  });
}

export async function balanceSheetApi(
  args: AuthArgs,
  fiscalYearId: string,
  asOfDate: string,
  includeNonFinal = false
): Promise<BalanceSheetReport> {
  return apiFetch<BalanceSheetReport>('/accounting/reports/balance-sheet', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: fiscalYearId,
      as_of_date: asOfDate,
      include_non_final: includeNonFinal ? 'true' : undefined,
    },
  });
}

export async function profitLossApi(
  args: AuthArgs,
  fiscalYearId: string,
  fromDate: string,
  toDate: string,
  includeNonFinal = false
): Promise<PnLReport> {
  return apiFetch<PnLReport>('/accounting/reports/profit-loss', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: fiscalYearId,
      from_date: fromDate,
      to_date: toDate,
      include_non_final: includeNonFinal ? 'true' : undefined,
    },
  });
}

// ── Cash Flow Statement ─────────────────────────────────────────

export type CashFlowMethod = 'direct' | 'indirect';

export type CashFlowLine = {
  label: string;
  amount: string;
  is_subtotal: boolean;
  is_negative: boolean;
  account_code?: string;
};

export type CashFlowSection = {
  category: 'operating' | 'investing' | 'financing' | 'none';
  title: string;
  lines: CashFlowLine[];
  subtotal: string;
};

export type CashFlowReport = {
  method: CashFlowMethod;
  from_date: string;
  to_date: string;
  operating: CashFlowSection;
  investing: CashFlowSection;
  financing: CashFlowSection;
  net_cash_change: string;
  cash_at_beginning: string;
  cash_at_end: string;
  calculated_net_change: string;
  is_balanced: boolean;
  difference: string;
};

export async function cashFlowApi(
  args: AuthArgs,
  fiscalYearId: string,
  fromDate: string,
  toDate: string,
  method: CashFlowMethod = 'indirect'
): Promise<CashFlowReport> {
  return apiFetch<CashFlowReport>('/accounting/reports/cash-flow', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: fiscalYearId,
      from_date: fromDate,
      to_date: toDate,
      method,
    },
  });
}

export async function accountBrowseApi(
  args: AuthArgs,
  filter: ReportFilter
): Promise<AccountBrowseNode[]> {
  return apiFetch<AccountBrowseNode[]>('/accounting/reports/account-browse', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      fiscal_year_id: filter.fiscal_year_id,
      from_date: filter.from_date,
      to_date: filter.to_date,
      include_non_final: filter.include_non_final ? 'true' : undefined,
    },
  });
}

// ── Excel URL builders — برای دانلود مستقیم ─────────────────────

export function trialBalanceXlsxUrl(filter: ReportFilter): string {
  const qs = new URLSearchParams({
    fiscal_year_id: filter.fiscal_year_id,
    format: 'xlsx',
  });
  if (filter.from_date) qs.set('from_date', filter.from_date);
  if (filter.to_date) qs.set('to_date', filter.to_date);
  if (filter.include_non_final) qs.set('include_non_final', 'true');
  return `/api/v1/accounting/reports/trial-balance?${qs.toString()}`;
}

export function generalLedgerXlsxUrl(accountId: string, filter: ReportFilter): string {
  const qs = new URLSearchParams({
    fiscal_year_id: filter.fiscal_year_id,
    format: 'xlsx',
  });
  if (filter.from_date) qs.set('from_date', filter.from_date);
  if (filter.to_date) qs.set('to_date', filter.to_date);
  return `/api/v1/accounting/reports/general-ledger/${accountId}?${qs.toString()}`;
}

export function balanceSheetXlsxUrl(fiscalYearId: string, asOfDate: string): string {
  const qs = new URLSearchParams({
    fiscal_year_id: fiscalYearId,
    as_of_date: asOfDate,
    format: 'xlsx',
  });
  return `/api/v1/accounting/reports/balance-sheet?${qs.toString()}`;
}

export function profitLossXlsxUrl(fiscalYearId: string, fromDate: string, toDate: string): string {
  const qs = new URLSearchParams({
    fiscal_year_id: fiscalYearId,
    from_date: fromDate,
    to_date: toDate,
    format: 'xlsx',
  });
  return `/api/v1/accounting/reports/profit-loss?${qs.toString()}`;
}

// ── Closing Workflow ─────────────────────────────────────────────

export async function closeRevenueExpenseApi(args: AuthArgs, fyId: string): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/fiscal-years/${fyId}/close-revenue-expense`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function transferProfitLossApi(args: AuthArgs, fyId: string): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/fiscal-years/${fyId}/transfer-profit-loss`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function closeBalanceSheetApi(args: AuthArgs, fyId: string): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/fiscal-years/${fyId}/close-balance-sheet`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function createOpeningEntryApi(
  args: AuthArgs,
  closedFyId: string,
  nextFyId: string,
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/fiscal-years/${closedFyId}/opening-entry`, {
    method: 'POST',
    body: { next_fiscal_year_id: nextFyId },
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

// ── Closing Preview ────────────────────────────────────────────

export type ClosingPreviewLine = {
  account_id: string;
  account_code: string;
  account_name: string;
  description: string;
  debit: string;
  credit: string;
};

export type ClosingPreview = {
  step: 're' | 'pl' | 'bs' | 'opening';
  description: string;
  lines: ClosingPreviewLine[];
  total_debit: string;
  total_credit: string;
  net_effect: string;
};

export async function previewCloseRevenueExpenseApi(
  args: AuthArgs,
  fyId: string
): Promise<ClosingPreview> {
  return apiFetch<ClosingPreview>(`/accounting/fiscal-years/${fyId}/preview-close-re`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function previewTransferProfitLossApi(
  args: AuthArgs,
  fyId: string
): Promise<ClosingPreview> {
  return apiFetch<ClosingPreview>(`/accounting/fiscal-years/${fyId}/preview-transfer-pl`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function previewCloseBalanceSheetApi(
  args: AuthArgs,
  fyId: string
): Promise<ClosingPreview> {
  return apiFetch<ClosingPreview>(`/accounting/fiscal-years/${fyId}/preview-close-bs`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Pre-close Checklist ──────────────────────────────────────────

export type ChecklistItem = {
  code: string;
  title: string;
  description: string;
  severity: 'blocker' | 'warning' | 'info';
  passed: boolean;
  action_label?: string;
  action_url?: string;
};

export type ClosingChecklist = {
  items: ChecklistItem[];
  can_start: boolean;
  has_issues: boolean;
};

export async function getClosingChecklistApi(
  args: AuthArgs,
  fyId: string
): Promise<ClosingChecklist> {
  return apiFetch<ClosingChecklist>(`/accounting/fiscal-years/${fyId}/closing-checklist`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Full Reopen ───────────────────────────────────────────────────

export type ReopenResult = {
  deleted_entries: string[];
  fy_status_before: string;
  fy_status_after: string;
  next_fy_affected?: string;
};

export async function reopenFiscalYearFullApi(
  args: AuthArgs,
  fyId: string
): Promise<ReopenResult> {
  return apiFetch<ReopenResult>(`/accounting/fiscal-years/${fyId}/reopen-full`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Soft Delete & Restore ────────────────────────────────────────

export type DeletedListResult = {
  items: JournalEntry[];
  total: number;
  page: number;
  per_page: number;
};

export async function softDeleteJournalApi(
  args: AuthArgs,
  entryId: string,
  reason: string,
): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/accounting/journal/${entryId}/soft-delete`, {
    method: 'POST',
    body: { reason },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function restoreJournalApi(
  args: AuthArgs,
  entryId: string,
): Promise<{ restored: boolean }> {
  return apiFetch<{ restored: boolean }>(`/accounting/journal/${entryId}/restore`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listDeletedJournalsApi(
  args: AuthArgs,
  params?: { fyId?: string; page?: number; perPage?: number },
): Promise<DeletedListResult> {
  const q = new URLSearchParams();
  if (params?.fyId) q.set('fy', params.fyId);
  if (params?.page) q.set('page', String(params.page));
  if (params?.perPage) q.set('per_page', String(params.perPage));
  const qs = q.toString() ? `?${q.toString()}` : '';
  return apiFetch<DeletedListResult>(`/accounting/journal/deleted${qs}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Numbering Gaps & Compact ──────────────────────────────────────

export type NumberGap = {
  start_after: number;
  end_before: number;
  missing: number[];
  count: number;
  label: string;
};

export type GapReport = {
  tenant_id: string;
  fiscal_year_id: string;
  total_entries: number;
  highest_number: number;
  expected_highest: number;
  total_gaps: number;
  total_missing_numbers: number;
  gaps: NumberGap[];
};

export type RenumberOp = {
  entry_id: string;
  old_number: number;
  new_number: number;
  entry_date?: string;
};

export type CompactResult = {
  renumbered: number;
  skipped_locked: number;
  gaps_removed: number;
  new_seq_value: number;
  changes: RenumberOp[];
};

export async function getNumberingGapsApi(
  args: AuthArgs,
  fyId: string,
): Promise<GapReport> {
  return apiFetch<GapReport>(`/accounting/fiscal-years/${fyId}/numbering-gaps`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function compactNumberingApi(
  args: AuthArgs,
  fyId: string,
): Promise<CompactResult> {
  return apiFetch<CompactResult>(`/accounting/fiscal-years/${fyId}/compact-numbering`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// Cost Centers + Projects
// ════════════════════════════════════════════════════════════════

export type ProjectStatus = 'planning' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';

export type Project = {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  parent_id?: string | null;
  level: number;
  path: string;
  start_date?: string | null;
  end_date?: string | null;
  actual_end_date?: string | null;
  status: ProjectStatus;
  budget_amount: string;
  contract_amount: string;
  manager_user_id?: string | null;
  customer_sub_id?: string | null;
  progress_percent: number;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type CreateProjectRequest = {
  code?: string;
  name: string;
  description?: string;
  parent_id?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: ProjectStatus;
  budget_amount?: string;
  contract_amount?: string;
  manager_user_id?: string | null;
  customer_sub_id?: string | null;
  notes?: string;
};

export type UpdateProjectRequest = CreateProjectRequest & {
  actual_end_date?: string | null;
  progress_percent?: number;
  is_active?: boolean;
};

export type ProjectListResult = {
  items: Project[];
  total: number;
  page: number;
  per_page: number;
};

export async function listProjectsApi(
  args: AuthArgs,
  params?: { status?: ProjectStatus; page?: number; perPage?: number }
): Promise<ProjectListResult> {
  const q: Record<string, string | undefined> = {
    page: params?.page ? String(params.page) : undefined,
    per_page: params?.perPage ? String(params.perPage) : undefined,
    status: params?.status,
  };
  return apiFetch<ProjectListResult>('/accounting/projects', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: q,
  });
}

export async function getProjectApi(args: AuthArgs, id: string): Promise<Project> {
  return apiFetch<Project>(`/accounting/projects/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createProjectApi(args: AuthArgs, req: CreateProjectRequest): Promise<Project> {
  return apiFetch<Project>('/accounting/projects', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateProjectApi(args: AuthArgs, id: string, req: UpdateProjectRequest): Promise<Project> {
  return apiFetch<Project>(`/accounting/projects/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteProjectApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/accounting/projects/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Cost Center ──────────────────────────────────────────────────

export type CostCenterType = 'branch' | 'department' | 'team' | 'machine' | 'product_line' | 'other';

export type CostCenter = {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  parent_id?: string | null;
  level: number;
  path: string;
  center_type: CostCenterType;
  annual_budget: string;
  manager_user_id?: string | null;
  address: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type CreateCostCenterRequest = {
  code?: string;
  name: string;
  description?: string;
  parent_id?: string | null;
  center_type?: CostCenterType;
  annual_budget?: string;
  manager_user_id?: string | null;
  address?: string;
  notes?: string;
};

export type UpdateCostCenterRequest = CreateCostCenterRequest & {
  is_active?: boolean;
};

export async function listCostCentersApi(
  args: AuthArgs,
  centerType?: CostCenterType
): Promise<CostCenter[]> {
  const q: Record<string, string | undefined> = {
    center_type: centerType,
  };
  return apiFetch<CostCenter[]>('/accounting/cost-centers', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: q,
  });
}

export async function getCostCenterApi(args: AuthArgs, id: string): Promise<CostCenter> {
  return apiFetch<CostCenter>(`/accounting/cost-centers/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createCostCenterApi(args: AuthArgs, req: CreateCostCenterRequest): Promise<CostCenter> {
  return apiFetch<CostCenter>('/accounting/cost-centers', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateCostCenterApi(args: AuthArgs, id: string, req: UpdateCostCenterRequest): Promise<CostCenter> {
  return apiFetch<CostCenter>(`/accounting/cost-centers/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteCostCenterApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/accounting/cost-centers/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Dimensional P&L ──────────────────────────────────────────────

export type AccountAmount = {
  account_id: string;
  account_code: string;
  account_name: string;
  amount: string;
};

export type DimensionPnLLine = {
  sub_id: string;
  sub_code: string;
  sub_name: string;
  total_revenue: string;
  total_expense: string;
  net_income: string;
  revenue_lines: AccountAmount[];
  expense_lines: AccountAmount[];
};

export type DimensionPnLReport = {
  dimension_type_code: string;
  dimension_type_name: string;
  from_date: string;
  to_date: string;
  lines: DimensionPnLLine[];
  grand_revenue: string;
  grand_expense: string;
  grand_net_income: string;
};

export async function dimensionalPnLApi(
  args: AuthArgs,
  fiscalYearId: string,
  dimensionTypeId: string,
  fromDate: string,
  toDate: string,
): Promise<DimensionPnLReport> {
  return apiFetch<DimensionPnLReport>('/accounting/reports/dimensional-pnl', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      fiscal_year_id: fiscalYearId,
      dimension_type_id: dimensionTypeId,
      from_date: fromDate,
      to_date: toDate,
    },
  });
}

// ════════════════════════════════════════════════════════════════
// Adjusting Entries (تعدیلات پایان دوره)
// ════════════════════════════════════════════════════════════════

export type AdjustmentType =
  | 'prepaid_expense' | 'unearned_revenue'
  | 'accrued_expense' | 'accrued_revenue'
  | 'depreciation' | 'bad_debt_provision'
  | 'inventory_adjustment' | 'custom';

export type AdjustmentStatus = 'pending' | 'executed' | 'reversed' | 'cancelled';

export type AdjustingEntry = {
  id: string;
  fiscal_year_id: string;
  adjustment_type: AdjustmentType;
  adjustment_type_label: string;
  title: string;
  description: string;
  total_amount: string;
  debit_account_id: string;
  credit_account_id: string;
  adjustment_date: string;
  reverse_date?: string;
  status: AdjustmentStatus;
  adjustment_entry_id?: string;
  reversal_entry_id?: string;
  is_recurring: boolean;
  auto_reverse: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type AdjustmentSchedule = {
  id: string;
  period_no: number;
  period_date: string;
  amount: string;
  status: 'pending' | 'executed' | 'cancelled';
  journal_entry_id?: string;
};

export type CreateAdjustingRequest = {
  fiscal_year_id: string;
  adjustment_type: AdjustmentType;
  title: string;
  description?: string;
  total_amount: string;
  debit_account_id: string;
  credit_account_id: string;
  adjustment_date: string;
  reverse_date?: string | null;
  is_recurring?: boolean;
  auto_reverse?: boolean;
  notes?: string;
  num_periods?: number;
};

export type UpdateAdjustingRequest = Omit<CreateAdjustingRequest, 'fiscal_year_id' | 'adjustment_type' | 'num_periods'>;

export async function listAdjustingApi(
  args: AuthArgs,
  fyId: string,
  status?: AdjustmentStatus,
): Promise<AdjustingEntry[]> {
  return apiFetch<AdjustingEntry[]>('/accounting/adjusting-entries', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { fy: fyId, status },
  });
}

export async function getAdjustingApi(args: AuthArgs, id: string): Promise<AdjustingEntry> {
  return apiFetch<AdjustingEntry>(`/accounting/adjusting-entries/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createAdjustingApi(args: AuthArgs, req: CreateAdjustingRequest): Promise<AdjustingEntry> {
  return apiFetch<AdjustingEntry>('/accounting/adjusting-entries', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateAdjustingApi(args: AuthArgs, id: string, req: UpdateAdjustingRequest): Promise<AdjustingEntry> {
  return apiFetch<AdjustingEntry>(`/accounting/adjusting-entries/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteAdjustingApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/accounting/adjusting-entries/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function cancelAdjustingApi(args: AuthArgs, id: string): Promise<{ cancelled: boolean }> {
  return apiFetch<{ cancelled: boolean }>(`/accounting/adjusting-entries/${id}/cancel`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export type AdjustingActionResult = {
  executed?: boolean;
  reversed?: boolean;
  journal_entry_id: string;
  document_number: number;
  journal_number?: number;
};

export async function executeAdjustingApi(args: AuthArgs, id: string): Promise<AdjustingActionResult> {
  return apiFetch<AdjustingActionResult>(`/accounting/adjusting-entries/${id}/execute`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function reverseAdjustingApi(args: AuthArgs, id: string): Promise<AdjustingActionResult> {
  return apiFetch<AdjustingActionResult>(`/accounting/adjusting-entries/${id}/reverse`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listAdjustingSchedulesApi(args: AuthArgs, id: string): Promise<AdjustmentSchedule[]> {
  return apiFetch<AdjustmentSchedule[]>(`/accounting/adjusting-entries/${id}/schedules`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// Currencies + Exchange Rates + FX
// ════════════════════════════════════════════════════════════════

export type Currency = {
  code: string;
  name: string;
  symbol: string;
  decimal_places: number;
  is_active: boolean;
};

export type ExchangeRate = {
  id: string;
  from_currency: string;
  to_currency: string;
  rate: string;
  rate_date: string;
  created_at: string;
};

export type UpsertRateRequest = {
  from_currency: string;
  to_currency: string;
  rate: string;
  rate_date: string;
};

export async function listCurrenciesApi(args: AuthArgs, scope?: 'tenant' | 'all'): Promise<Currency[]> {
  return apiFetch<Currency[]>('/accounting/currencies', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { scope: scope === 'tenant' ? 'tenant' : undefined },
  });
}

export async function listExchangeRatesApi(
  args: AuthArgs,
  params?: { from?: string; to?: string; fromDate?: string; toDate?: string },
): Promise<ExchangeRate[]> {
  return apiFetch<ExchangeRate[]>('/accounting/exchange-rates', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      from: params?.from, to: params?.to,
      from_date: params?.fromDate, to_date: params?.toDate,
    },
  });
}

export async function upsertExchangeRateApi(args: AuthArgs, req: UpsertRateRequest): Promise<{ saved: boolean }> {
  return apiFetch<{ saved: boolean }>('/accounting/exchange-rates', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteExchangeRateApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/accounting/exchange-rates/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── FX Settings ──────────────────────────────────────────────────

export type FxSettings = {
  base_currency: string;
  fx_gain_account_id?: string | null;
  fx_loss_account_id?: string | null;
  rate_source: 'manual' | 'cbi' | 'tgju';
};

export type UpdateFxSettingsRequest = {
  fx_gain_account_id?: string | null;
  fx_loss_account_id?: string | null;
  rate_source: 'manual' | 'cbi' | 'tgju';
};

export async function getFxSettingsApi(args: AuthArgs): Promise<FxSettings> {
  return apiFetch<FxSettings>('/accounting/fx/settings', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateFxSettingsApi(args: AuthArgs, req: UpdateFxSettingsRequest): Promise<FxSettings> {
  return apiFetch<FxSettings>('/accounting/fx/settings', {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── FX Balances + Revaluation ────────────────────────────────────

export type CurrencyBalance = {
  account_id: string;
  account_code: string;
  account_name: string;
  currency_code: string;
  fc_balance: string;
  irr_balance: string;
  avg_rate: string;
};

export async function getForeignBalancesApi(
  args: AuthArgs, fyId: string, asOf?: string,
): Promise<CurrencyBalance[]> {
  return apiFetch<CurrencyBalance[]>('/accounting/fx/balances', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { fiscal_year_id: fyId, as_of: asOf },
  });
}

export type FxRevaluationLine = {
  id: string;
  account_id: string;
  account_code: string;
  account_name: string;
  currency_code: string;
  fc_balance: string;
  old_irr_balance: string;
  new_rate: string;
  new_irr_balance: string;
  difference: string;
};

export type FxRevaluation = {
  id: string;
  fiscal_year_id: string;
  revaluation_date: string;
  rates_snapshot: Record<string, string>;
  total_gain: string;
  total_loss: string;
  net_amount: string;
  journal_entry_id?: string;
  status: 'pending' | 'executed' | 'cancelled';
  notes: string;
  created_at: string;
  executed_at?: string;
  lines?: FxRevaluationLine[];
};

export type PreviewRevaluationRequest = {
  fiscal_year_id: string;
  revaluation_date: string;
  rates: Record<string, string>;
};

export type CreateRevaluationRequest = PreviewRevaluationRequest & {
  notes?: string;
};

export async function previewFxRevaluationApi(
  args: AuthArgs, req: PreviewRevaluationRequest,
): Promise<FxRevaluation> {
  return apiFetch<FxRevaluation>('/accounting/fx/revaluations/preview', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createFxRevaluationApi(
  args: AuthArgs, req: CreateRevaluationRequest,
): Promise<{ revaluation: FxRevaluation; journal_entry_id: string; document_number: number }> {
  return apiFetch('/accounting/fx/revaluations', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listFxRevaluationsApi(args: AuthArgs, fyId: string): Promise<FxRevaluation[]> {
  return apiFetch<FxRevaluation[]>('/accounting/fx/revaluations', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { fiscal_year_id: fyId },
  });
}

export async function getFxRevaluationApi(args: AuthArgs, id: string): Promise<FxRevaluation> {
  return apiFetch<FxRevaluation>(`/accounting/fx/revaluations/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function cancelFxRevaluationApi(args: AuthArgs, id: string): Promise<{ cancelled: boolean }> {
  return apiFetch<{ cancelled: boolean }>(`/accounting/fx/revaluations/${id}/cancel`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// Budgeting
// ════════════════════════════════════════════════════════════════

export type BudgetType = 'soft' | 'hard';

export type AccountBudget = {
  id: string;
  fiscal_year_id: string;
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  annual_budget: string;
  monthly_budget: string[];
  budget_type: BudgetType;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type UpsertBudgetRequest = {
  fiscal_year_id: string;
  account_id: string;
  annual_budget: string;
  monthly_budget?: string[];
  budget_type?: BudgetType;
  notes?: string;
};

export async function listBudgetsApi(args: AuthArgs, fyId: string): Promise<AccountBudget[]> {
  return apiFetch<AccountBudget[]>('/accounting/budgets', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { fy: fyId },
  });
}

export async function getBudgetApi(args: AuthArgs, id: string): Promise<AccountBudget> {
  return apiFetch<AccountBudget>(`/accounting/budgets/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function upsertBudgetApi(args: AuthArgs, req: UpsertBudgetRequest): Promise<AccountBudget> {
  return apiFetch<AccountBudget>('/accounting/budgets', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteBudgetApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/accounting/budgets/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Variance Report ──────────────────────────────────────────────

export type VarianceLine = {
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  budget_amount: string;
  actual_amount: string;
  variance_amount: string;
  variance_percent: string;
  monthly_budgets: string[];
  monthly_actuals: string[];
};

export type VarianceReport = {
  fiscal_year_id: string;
  as_of_date: string;
  lines: VarianceLine[];
  total_budget: string;
  total_actual: string;
  total_variance: string;
};

export async function getVarianceReportApi(
  args: AuthArgs,
  fyId: string,
  asOf?: string,
  accountType?: 'revenue' | 'expense',
): Promise<VarianceReport> {
  return apiFetch<VarianceReport>('/accounting/reports/variance', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      fiscal_year_id: fyId,
      as_of: asOf,
      account_type: accountType,
    },
  });
}
