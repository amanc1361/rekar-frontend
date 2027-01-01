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
  /** تفصیلی‌ها — اختیاری، بیش از یکی مجاز */
  tafsili_ids?: string[];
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
  input: JournalCreateInput,
  confirmAuto = false,
): Promise<JournalEntry> {
  return apiFetch<JournalEntry>(`/accounting/journal/${id}${confirmAuto ? '?confirm_auto=1' : ''}`, {
    method: 'PUT',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteJournalApi(args: AuthArgs, id: string, confirmAuto = false): Promise<void> {
  return apiFetch<void>(`/accounting/journal/${id}${confirmAuto ? '?confirm_auto=1' : ''}`, {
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

export type BulkPromoteParams = {
  fiscal_year_id: string;
  target: 'temp' | 'final';
  from_number?: number;
  to_number?: number;
  from_date?: string;
  to_date?: string;
  /** اسناد انتخاب‌شده در فهرست — جای بازه‌ها */
  entry_ids?: string[];
};

export type BulkPromoteResult = {
  total: number;
  promoted: number;
  skipped: number;
  failed: number;
  errors: { document_number: number; message: string }[];
};

export async function bulkPromoteApi(args: AuthArgs, params: BulkPromoteParams): Promise<BulkPromoteResult> {
  return apiFetch<BulkPromoteResult>(`/accounting/journal/bulk-promote`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: params,
  });
}

export async function downgradeToDraftApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/accounting/journal/${id}/downgrade-draft`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function voidJournalApi(args: AuthArgs, id: string, reason: string, confirmAuto = false): Promise<void> {
  await apiFetch(`/accounting/journal/${id}/void${confirmAuto ? '?confirm_auto=1' : ''}`, {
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
  input: { name: string; description?: string; start_date: string; end_date: string }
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
  input: { name: string; description?: string; start_date: string; end_date: string }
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

export async function updateTemplateApi(
  args: AuthArgs,
  id: string,
  input: CreateTemplateInput
): Promise<EntryTemplate> {
  return apiFetch<EntryTemplate>(`/accounting/templates/${id}`, {
    method: 'PUT',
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

export type RecurringInput = {
  template_id: string;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  day_of_month?: number;
  day_of_week?: number;
  start_date: string;
  end_date?: string;
  variable_values?: Record<string, string>;
};

export async function getRecurringApi(args: AuthArgs, id: string): Promise<RecurringEntry> {
  return apiFetch<RecurringEntry>(`/accounting/recurring/${id}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function updateRecurringApi(
  args: AuthArgs,
  id: string,
  input: RecurringInput
): Promise<RecurringEntry> {
  return apiFetch<RecurringEntry>(`/accounting/recurring/${id}`, {
    method: 'PUT',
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
    status?: 'draft' | 'temp' | 'final';
    // یکی از سه حالت: بازه‌ی تاریخ، بازه‌ی شماره، یا اسناد انتخاب‌شده
    from_date?: string;
    to_date?: string;
    from_number?: number;
    to_number?: number;
    entry_ids?: string[];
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
  include_final?: boolean;
  level?: number;
  from_doc?: number;
  to_doc?: number;
  limit?: number;
  offset?: number;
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
      level: filter.level && filter.level > 0 ? String(filter.level) : undefined,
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
  tafsiliType: number | null | undefined,
  filter: ReportFilter
): Promise<SLReport> {
  return apiFetch<SLReport>(
    `/accounting/reports/subsidiary-ledger/${accountId}`,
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

// ── Excel URL builders — ورودی downloadReportXlsx (دانلود احرازشده) ──

export function trialBalanceXlsxUrl(filter: ReportFilter): string {
  const qs = new URLSearchParams({
    fiscal_year_id: filter.fiscal_year_id,
    format: 'xlsx',
  });
  if (filter.from_date) qs.set('from_date', filter.from_date);
  if (filter.to_date) qs.set('to_date', filter.to_date);
  qs.set('include_non_final', String(filter.include_non_final ?? false));
  qs.set('include_final', String(filter.include_final ?? true));
  if (filter.level && filter.level > 0) qs.set('level', String(filter.level));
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

export function balanceSheetXlsxUrl(fiscalYearId: string, asOfDate: string, includeNonFinal = false, includeFinal = true): string {
  const qs = new URLSearchParams({
    fiscal_year_id: fiscalYearId,
    as_of_date: asOfDate,
    include_non_final: String(includeNonFinal),
    include_final: String(includeFinal),
    format: 'xlsx',
  });
  return `/api/v1/accounting/reports/balance-sheet?${qs.toString()}`;
}

export function profitLossXlsxUrl(fiscalYearId: string, fromDate: string, toDate: string, includeNonFinal = false, includeFinal = true): string {
  const qs = new URLSearchParams({
    fiscal_year_id: fiscalYearId,
    from_date: fromDate,
    to_date: toDate,
    include_non_final: String(includeNonFinal),
    include_final: String(includeFinal),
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

export type SoftDeleteResult = {
  deleted: boolean;
  renumber_result?: CompactResult;
};

export async function softDeleteJournalApi(
  args: AuthArgs,
  entryId: string,
  reason: string,
  renumber = false,
  confirmAuto = false,
): Promise<SoftDeleteResult> {
  return apiFetch<SoftDeleteResult>(`/accounting/journal/${entryId}/soft-delete${confirmAuto ? '?confirm_auto=1' : ''}`, {
    method: 'POST',
    body: { reason, renumber },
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

// ════════════════════════════════════════════════════════════════
// Cost Centers + Projects
// ════════════════════════════════════════════════════════════════

// ── Cost Center ──────────────────────────────────────────────────

/** نوع مرکز هزینه — هر مرکز یک تفصیلی نوع‌دار دارد: غیرتولیدی ۳۱، تولیدی ۳۲، خدماتی ۳۳ */
export type CostCenterType = 'non_production' | 'production' | 'service';

export type CostCenter = {
  id: string;
  /** کد تفصیلی مرکز (مثلاً ۳۲۰۰۰۰۱) */
  code: string;
  name: string;
  center_type: CostCenterType;
  accounting_detail_id: string;
  description: string;
  is_active: boolean;
  /** تفصیلی‌اش در سند آمده: نوع قابل تغییر نیست و حذف نمی‌شود */
  in_use: boolean;
};

export type CreateCostCenterRequest = {
  name: string;
  center_type: CostCenterType;
  description?: string;
  is_active?: boolean;
};

export type UpdateCostCenterRequest = CreateCostCenterRequest;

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
  tafsili_type: number;
  tafsili_type_name: string;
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
  tafsiliType: number,
  fromDate: string,
  toDate: string,
): Promise<DimensionPnLReport> {
  return apiFetch<DimensionPnLReport>('/accounting/reports/dimensional-pnl', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      fiscal_year_id: fiscalYearId,
      tafsili_type: String(tafsiliType),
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

export type UpdateFxSettingsRequest = {
  fx_gain_account_id?: string | null;
  fx_loss_account_id?: string | null;
  rate_source: 'manual' | 'cbi' | 'tgju';
};

// ── FX Balances + Revaluation ────────────────────────────────────

export type PreviewRevaluationRequest = {
  fiscal_year_id: string;
  revaluation_date: string;
  rates: Record<string, string>;
};

export type CreateRevaluationRequest = PreviewRevaluationRequest & {
  notes?: string;
};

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

// ════════════════════════════════════════════════════════════════
// Bank Reconciliation
// ════════════════════════════════════════════════════════════════

// ── Statements ──────────────────────────────────────────────────

// ── Transactions ────────────────────────────────────────────────

// ── Matches ─────────────────────────────────────────────────────

// ── Suggestions ─────────────────────────────────────────────────

export type MatchSuggestion = {
  journal_line_id: string;
  journal_entry_id: string;
  document_number: number;
  entry_date: string;
  line_description: string;
  line_debit: string;
  line_credit: string;
  confidence: number;
  reasons: string[];
};

// ── Reconciliations ─────────────────────────────────────────────

// ════════════════════════════════════════════════════════════════
// Management Dashboard
// ════════════════════════════════════════════════════════════════

export type DashboardKPIs = {
  total_revenue_ytd: string;
  total_expense_ytd: string;
  net_profit_ytd: string;
  profit_margin: string;
  revenue_growth_pct: string;
  expense_growth_pct: string;
  cash_and_bank_balance: string;
  total_receivables: string;
  total_payables: string;
  current_ratio: string;
  quick_ratio: string;
  debt_to_asset_ratio: string;
  total_accounts_count: number;
  open_entries_count: number;
  unreconciled_tx_count: number;
};

export type MonthlyDataPoint = {
  month_no: number;
  year: number;
  revenue: string;
  expense: string;
  net_flow: string;
  balance: string;
};

export type DistributionItem = {
  account_id: string;
  account_code: string;
  account_name: string;
  amount: string;
  percentage: string;
};

export type EntityBalance = {
  entity_id: string;
  entity_name: string;
  entity_type: string;
  balance: string;
};

export type DashboardAlertSeverity = 'info' | 'warning' | 'danger';

export type DashboardAlert = {
  type: string;
  severity: DashboardAlertSeverity;
  title: string;
  description: string;
  count: number;
  action_url: string;
};

export type DashboardSnapshot = {
  fiscal_year_id: string;
  fiscal_year_name: string;
  as_of_date: string;
  kpis: DashboardKPIs;
  monthly_revenue_expense: MonthlyDataPoint[];
  monthly_cash_balance: MonthlyDataPoint[];
  expense_distribution: DistributionItem[];
  revenue_distribution: DistributionItem[];
  top_receivables: EntityBalance[];
  top_payables: EntityBalance[];
  alerts: DashboardAlert[];
};

export async function getDashboardApi(
  args: AuthArgs, fiscalYearId: string, asOf?: string,
): Promise<DashboardSnapshot> {
  return apiFetch<DashboardSnapshot>('/accounting/dashboard', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { fiscal_year_id: fiscalYearId, as_of: asOf },
  });
}

// ════════════════════════════════════════════════════════════════
// Cheque Management
// ════════════════════════════════════════════════════════════════

export type ChequeDirection = 'received' | 'issued';
export type ChequeStatus =
  | 'in_hand' | 'deposited' | 'cleared' | 'bounced'
  | 'endorsed' | 'returned_to_payer'
  | 'issued' | 'cancelled';

export type ChequeUrgency = 'overdue' | 'urgent' | 'soon' | 'upcoming' | 'future';

export type Cheque = {
  id: string;
  direction: ChequeDirection;
  cheque_number: string;
  cheque_serial: string;
  amount: string;
  currency_code: string;
  issue_date: string;
  due_date: string;
  bank_name: string;
  branch_name: string;
  bank_account_id?: string | null;
  bank_account_name: string;
  counterparty_id?: string | null;
  counterparty_name: string;
  payer_name: string;
  status: ChequeStatus;
  notes_account_id?: string | null;
  description: string;
  notes: string;
  days_until_due: number;
  urgency: ChequeUrgency;
  created_at: string;
  updated_at: string;
};

export type CreateChequeRequest = {
  direction: ChequeDirection;
  cheque_number: string;
  cheque_serial?: string;
  amount: string;
  currency_code?: string;
  issue_date: string;
  due_date: string;
  bank_name: string;
  branch_name?: string;
  bank_account_id?: string | null;
  counterparty_id?: string | null;
  counterparty_name: string;
  payer_name?: string;
  notes_account_id?: string | null;
  description?: string;
  notes?: string;
};

export type UpdateChequeRequest = {
  cheque_number: string;
  cheque_serial?: string;
  amount: string;
  issue_date: string;
  due_date: string;
  bank_name: string;
  branch_name?: string;
  counterparty_name: string;
  payer_name?: string;
  description?: string;
  notes?: string;
};

export type ChequeListFilters = {
  direction?: ChequeDirection;
  status?: ChequeStatus;
  from?: string;
  to?: string;
  counterparty?: string;
  bank_account?: string;
  only_active?: boolean;
  search?: string;
};

export async function listChequesApi(args: AuthArgs, filters?: ChequeListFilters): Promise<Cheque[]> {
  return apiFetch<Cheque[]>('/treasury/cheques', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      ...filters,
      only_active: filters?.only_active ? 'true' : undefined,
    } as any,
  });
}

export async function getChequeApi(args: AuthArgs, id: string): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createChequeApi(args: AuthArgs, req: CreateChequeRequest): Promise<Cheque> {
  return apiFetch<Cheque>('/treasury/cheques', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateChequeApi(args: AuthArgs, id: string, req: UpdateChequeRequest): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteChequeApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/treasury/cheques/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Events ──────────────────────────────────────────────────────

export type ChequeEventType =
  | 'receive' | 'deposit' | 'clear_received' | 'bounce_received'
  | 'endorse' | 'return_to_payer'
  | 'issue' | 'clear_issued' | 'bounce_issued' | 'cancel';

export type ChequeEvent = {
  id: string;
  event_type: ChequeEventType;
  event_date: string;
  related_bank_account_id?: string;
  related_bank_account_name: string;
  related_counterparty_id?: string;
  related_counterparty_name: string;
  reason: string;
  journal_entry_id?: string;
  document_number: number;
  fee_amount: string;
  description: string;
  created_at: string;
};

export async function listChequeEventsApi(args: AuthArgs, chequeId: string): Promise<ChequeEvent[]> {
  return apiFetch<ChequeEvent[]>(`/treasury/cheques/${chequeId}/events`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Stats + Calendar ────────────────────────────────────────────

export type ChequeStats = {
  received_in_hand: number;
  received_in_hand_amount: string;
  received_deposited: number;
  received_deposited_amount: string;
  issued_active: number;
  issued_active_amount: string;
  overdue_received: number;
  overdue_issued: number;
  overdue_amount: string;
  upcoming_received: number;
  upcoming_issued: number;
  upcoming_amount: string;
  bounced_count: number;
  bounced_amount: string;
};

export async function getChequeStatsApi(args: AuthArgs): Promise<ChequeStats> {
  return apiFetch<ChequeStats>('/treasury/cheques/stats', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getChequeCalendarApi(
  args: AuthArgs, from: string, to: string,
): Promise<Cheque[]> {
  return apiFetch<Cheque[]>('/treasury/cheques/calendar', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { from, to },
  });
}

// ── Settings ────────────────────────────────────────────────────

export type ChequeSettings = {
  notes_receivable_account_id?: string | null;
  notes_payable_account_id?: string | null;
  notes_in_collection_account_id?: string | null;
};

export async function getChequeSettingsApi(args: AuthArgs): Promise<ChequeSettings> {
  return apiFetch<ChequeSettings>('/treasury/cheques/settings', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateChequeSettingsApi(args: AuthArgs, req: ChequeSettings): Promise<ChequeSettings> {
  return apiFetch<ChequeSettings>('/treasury/cheques/settings', {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Operations ──────────────────────────────────────────────────

export type ChequeOperationResponse = {
  event: ChequeEvent;
  journal_entry_id: string;
  document_number: number;
};

export async function depositChequeApi(
  args: AuthArgs, id: string, bankAccountId: string, eventDate: string,
): Promise<ChequeOperationResponse> {
  return apiFetch<ChequeOperationResponse>(`/treasury/cheques/${id}/deposit`, {
    method: 'POST',
    body: { bank_account_id: bankAccountId, event_date: eventDate },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function clearChequeApi(
  args: AuthArgs, id: string, bankAccountId: string, eventDate: string,
): Promise<ChequeOperationResponse> {
  return apiFetch<ChequeOperationResponse>(`/treasury/cheques/${id}/clear`, {
    method: 'POST',
    body: { bank_account_id: bankAccountId, event_date: eventDate },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function bounceChequeApi(
  args: AuthArgs, id: string, reason: string, feeAmount: string, eventDate: string,
): Promise<ChequeOperationResponse> {
  return apiFetch<ChequeOperationResponse>(`/treasury/cheques/${id}/bounce`, {
    method: 'POST',
    body: { reason, fee_amount: feeAmount, event_date: eventDate },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function endorseChequeApi(
  args: AuthArgs, id: string, counterpartyId: string, eventDate: string,
): Promise<ChequeOperationResponse> {
  return apiFetch<ChequeOperationResponse>(`/treasury/cheques/${id}/endorse`, {
    method: 'POST',
    body: { counterparty_id: counterpartyId, event_date: eventDate },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function cancelChequeApi(
  args: AuthArgs, id: string, reason: string, eventDate: string,
): Promise<ChequeOperationResponse> {
  return apiFetch<ChequeOperationResponse>(`/treasury/cheques/${id}/cancel`, {
    method: 'POST',
    body: { reason, event_date: eventDate },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── افزوده‌های محلی ──
export function agingXlsxUrl(fiscalYearId: string, accountId: string, tafsiliType: number | null | undefined, asOfDate: string, direction: string): string {
  const qs = new URLSearchParams({ fiscal_year_id: fiscalYearId, account_id: accountId, ...(tafsiliType != null ? { tafsili_type: String(tafsiliType) } : {}), as_of_date: asOfDate, direction, format: 'xlsx' });
  return `/api/v1/accounting/reports/aging?${qs.toString()}`;
}

export function floatingTrialBalanceXlsxUrl(filter: ReportFilter, tafsiliType: number | null | undefined, accountId?: string | null): string {
  return `/api/v1/accounting/reports/floating-trial-balance?${reportQs(filter, { ...(tafsiliType != null ? { tafsili_type: String(tafsiliType) } : {}), account_id: accountId || undefined })}`;
}

function reportQs(filter: Partial<ReportFilter> & { fiscal_year_id: string }, extra: Record<string, string | undefined> = {}): string {
  const qs = new URLSearchParams({ fiscal_year_id: filter.fiscal_year_id, format: 'xlsx' });
  if (filter.from_date) qs.set('from_date', filter.from_date);
  if (filter.to_date) qs.set('to_date', filter.to_date);
  if (filter.include_non_final) qs.set('include_non_final', 'true');
  if (filter.level && filter.level > 0) qs.set('level', String(filter.level));
  if (filter.from_doc && filter.from_doc > 0) qs.set('from_doc', String(filter.from_doc));
  if (filter.to_doc && filter.to_doc > 0) qs.set('to_doc', String(filter.to_doc));
  for (const [k, v] of Object.entries(extra)) if (v) qs.set(k, v);
  return qs.toString();
}
