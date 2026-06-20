import { apiFetch } from "@/lib/api/client";
type AuthArgs = { accessToken: string; tenantId: string };
import type {
  CashBox, BankAccount, BankAccountType, Cheque, ChequeBook,
  ChequeDirection, ChequeStatus, TreasuryTransaction, TreasuryAccountType,
  TreasuryDirection, TreasuryMethod, InternalTransfer, BankStatement,
  TreasurySettings, MatchSuggestion,
} from '@/types/api';

export async function listCashBoxesApi(args: AuthArgs, opts: { is_active?: boolean } = {}): Promise<CashBox[]> {
  return apiFetch<CashBox[]>('/treasury/cash-boxes', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { is_active: opts.is_active ? 'true' : undefined },
  });
}

export type TreasuryAccountBalance = { id: string; name: string; type: string; balance: string };
export type MonthlyCashFlowPoint = { year: number; month: number; inflow: string; outflow: string };
export type MethodBreakdownPoint = { method: TreasuryMethod; amount: string; count: number };
export type TreasuryDashboard = {
  total_cash: string;
  total_bank: string;
  total_liquidity: string;
  cash_boxes: TreasuryAccountBalance[];
  bank_accounts: TreasuryAccountBalance[];
  monthly_cash_flow: MonthlyCashFlowPoint[];
  inflow_by_method: MethodBreakdownPoint[];
  outflow_by_method: MethodBreakdownPoint[];
};

export async function getTreasuryDashboardApi(args: AuthArgs, fiscalYearId: string): Promise<TreasuryDashboard> {
  return apiFetch<TreasuryDashboard>('/treasury/dashboard', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { fiscal_year_id: fiscalYearId },
  });
}

export async function getCashBoxApi(args: AuthArgs, id: string): Promise<CashBox> {
  return apiFetch<CashBox>(`/treasury/cash-boxes/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createCashBoxApi(args: AuthArgs, input: {
  code?: string; name: string; description?: string; currency_code?: string;
  ledger_account_id?: string | null; custodian_name?: string; location?: string;
  is_default?: boolean;
}): Promise<CashBox> {
  return apiFetch<CashBox>('/treasury/cash-boxes', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateCashBoxApi(args: AuthArgs, id: string, input: {
  name: string; description?: string; ledger_account_id?: string | null;
  custodian_name?: string; location?: string; is_active: boolean; is_default: boolean;
}): Promise<CashBox> {
  return apiFetch<CashBox>(`/treasury/cash-boxes/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteCashBoxApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch<void>(`/treasury/cash-boxes/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listBanksApi(args: AuthArgs, opts: { is_active?: boolean } = {}): Promise<BankAccount[]> {
  return apiFetch<BankAccount[]>('/treasury/banks', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { is_active: opts.is_active ? 'true' : undefined },
  });
}

export async function getBankApi(args: AuthArgs, id: string): Promise<BankAccount> {
  return apiFetch<BankAccount>(`/treasury/banks/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createBankApi(args: AuthArgs, input: {
  code?: string; name: string; description?: string;
  bank_name: string; branch_name?: string; branch_code?: string;
  account_number: string; iban?: string; card_number?: string; swift_code?: string;
  account_type?: BankAccountType; currency_code?: string;
  ledger_account_id?: string | null; holder_name?: string;
  opening_balance?: string; is_default?: boolean; notes?: string;
}): Promise<BankAccount> {
  return apiFetch<BankAccount>('/treasury/banks', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateBankApi(args: AuthArgs, id: string, input: {
  name: string; description?: string; branch_name?: string; branch_code?: string;
  iban?: string; card_number?: string; swift_code?: string;
  account_type?: BankAccountType; ledger_account_id?: string | null;
  holder_name?: string; is_active: boolean; is_default: boolean; notes?: string;
}): Promise<BankAccount> {
  return apiFetch<BankAccount>(`/treasury/banks/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteBankApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch<void>(`/treasury/banks/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listChequesApi(
  args: AuthArgs,
  opts: {
    direction?: ChequeDirection; status?: ChequeStatus;
    customer_id?: string; supplier_id?: string;
    from?: string; to?: string; due_from?: string; due_to?: string;
    search?: string; page?: number; per_page?: number;
  } = {}
): Promise<{ data: Cheque[]; total: number; page: number; per_page: number }> {
  return apiFetch('/treasury/cheques', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      direction: opts.direction, status: opts.status,
      customer_id: opts.customer_id, supplier_id: opts.supplier_id,
      from: opts.from, to: opts.to, due_from: opts.due_from, due_to: opts.due_to,
      search: opts.search,
      page: opts.page ? String(opts.page) : undefined,
      per_page: opts.per_page ? String(opts.per_page) : undefined,
    },
  });
}

export async function getChequeApi(args: AuthArgs, id: string): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createChequeApi(args: AuthArgs, input: {
  direction: ChequeDirection;
  cheque_number: string; serial_number?: string;
  bank_account_id?: string | null; cheque_book_id?: string | null;
  bank_name?: string; branch_name?: string;
  issue_date: string; due_date: string;
  amount: string; currency_code?: string;
  payer_name: string; payer_id_no?: string; payee_name?: string;
  customer_id?: string | null; supplier_id?: string | null;
  description?: string; notes?: string;
}): Promise<Cheque> {
  return apiFetch<Cheque>('/treasury/cheques', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteChequeApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch<void>(`/treasury/cheques/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function depositChequeApi(args: AuthArgs, id: string, input: {
  bank_account_id: string; fiscal_year_id: string; deposit_date: string;
}): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/deposit`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function clearChequeApi(args: AuthArgs, id: string, clearedDate: string): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/clear`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { cleared_date: clearedDate },
  });
}

export async function bounceChequeApi(args: AuthArgs, id: string, input: {
  customer_account_id: string; fiscal_year_id: string; bounced_date: string; reason: string;
}): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/bounce`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function returnChequeToPayerApi(args: AuthArgs, id: string, reason: string): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/return-to-payer`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { reason },
  });
}

export async function issueChequeApi(args: AuthArgs, id: string): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/issue`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function payChequeApi(args: AuthArgs, id: string, paidDate: string): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/pay`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { cleared_date: paidDate },
  });
}

export async function bounceIssuedChequeApi(args: AuthArgs, id: string, input: { bounced_date: string; reason: string }): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/bounce-issued`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function cancelChequeApi(args: AuthArgs, id: string, reason: string): Promise<Cheque> {
  return apiFetch<Cheque>(`/treasury/cheques/${id}/cancel`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { reason },
  });
}

export async function listChequeBooksApi(args: AuthArgs, bankId: string): Promise<ChequeBook[]> {
  return apiFetch<ChequeBook[]>('/treasury/cheque-books', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { bank_account_id: bankId },
  });
}

export async function createChequeBookApi(args: AuthArgs, input: {
  bank_account_id: string; series_number: string; start_number: number; end_number: number;
  received_date: string; notes?: string;
}): Promise<ChequeBook> {
  return apiFetch<ChequeBook>('/treasury/cheque-books', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteChequeBookApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch<void>(`/treasury/cheque-books/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listTransactionsApi(
  args: AuthArgs,
  opts: {
    fiscal_year_id?: string; account_type?: TreasuryAccountType;
    cash_box_id?: string; bank_account_id?: string;
    direction?: TreasuryDirection; method?: TreasuryMethod;
    from?: string; to?: string; is_reconciled?: boolean; is_voided?: boolean;
    search?: string; page?: number; per_page?: number;
  } = {}
): Promise<{ data: TreasuryTransaction[]; total: number; page: number; per_page: number }> {
  return apiFetch('/treasury/transactions', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      fiscal_year_id: opts.fiscal_year_id, account_type: opts.account_type,
      cash_box_id: opts.cash_box_id, bank_account_id: opts.bank_account_id,
      direction: opts.direction, method: opts.method,
      from: opts.from, to: opts.to,
      is_reconciled: opts.is_reconciled !== undefined ? String(opts.is_reconciled) : undefined,
      is_voided: opts.is_voided !== undefined ? String(opts.is_voided) : undefined,
      search: opts.search,
      page: opts.page ? String(opts.page) : undefined,
      per_page: opts.per_page ? String(opts.per_page) : undefined,
    },
  });
}

export async function getTransactionApi(args: AuthArgs, id: string): Promise<TreasuryTransaction> {
  return apiFetch<TreasuryTransaction>(`/treasury/transactions/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createTransactionApi(args: AuthArgs, input: {
  fiscal_year_id: string; transaction_date: string;
  direction: TreasuryDirection; method: TreasuryMethod;
  account_type: TreasuryAccountType;
  cash_box_id?: string | null; bank_account_id?: string | null;
  amount: string; currency_code?: string;
  counterparty_account_id?: string | null;
  reference?: string; description?: string;
  cheque_id?: string | null;
}): Promise<TreasuryTransaction> {
  return apiFetch<TreasuryTransaction>('/treasury/transactions', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function voidTransactionApi(args: AuthArgs, id: string, reason: string): Promise<void> {
  await apiFetch<void>(`/treasury/transactions/${id}/void`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { reason },
  });
}

export async function listTransfersApi(
  args: AuthArgs,
  opts: { fiscal_year_id?: string; from?: string; to?: string; page?: number; per_page?: number } = {}
): Promise<{ data: InternalTransfer[]; total: number; page: number; per_page: number }> {
  return apiFetch('/treasury/transfers', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      fiscal_year_id: opts.fiscal_year_id,
      from: opts.from, to: opts.to,
      page: opts.page ? String(opts.page) : undefined,
      per_page: opts.per_page ? String(opts.per_page) : undefined,
    },
  });
}

export async function getTransferApi(args: AuthArgs, id: string): Promise<InternalTransfer> {
  return apiFetch<InternalTransfer>(`/treasury/transfers/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createTransferApi(args: AuthArgs, input: {
  fiscal_year_id: string; transfer_date: string;
  from_type: TreasuryAccountType; from_cash_box_id?: string | null; from_bank_id?: string | null;
  to_type: TreasuryAccountType; to_cash_box_id?: string | null; to_bank_id?: string | null;
  amount: string; fee?: string; fee_account_id?: string | null;
  method: TreasuryMethod;
  reference?: string; description?: string;
}): Promise<InternalTransfer> {
  return apiFetch<InternalTransfer>('/treasury/transfers', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function voidTransferApi(args: AuthArgs, id: string, reason: string): Promise<void> {
  await apiFetch<void>(`/treasury/transfers/${id}/void`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: { reason },
  });
}

export async function listStatementsApi(args: AuthArgs, bankId: string): Promise<BankStatement[]> {
  return apiFetch<BankStatement[]>('/treasury/statements', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { bank_account_id: bankId },
  });
}

export async function getStatementApi(args: AuthArgs, id: string): Promise<BankStatement> {
  return apiFetch<BankStatement>(`/treasury/statements/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createStatementApi(args: AuthArgs, input: {
  bank_account_id: string; statement_date: string;
  period_start: string; period_end: string;
  opening_balance: string; closing_balance: string; notes?: string;
  lines: Array<{ line_date: string; description: string; reference?: string; debit: string; credit: string }>;
}): Promise<BankStatement> {
  return apiFetch<BankStatement>('/treasury/statements', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteStatementApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch<void>(`/treasury/statements/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function suggestStatementMatchesApi(args: AuthArgs, statementId: string): Promise<MatchSuggestion[]> {
  return apiFetch<MatchSuggestion[]>(`/treasury/statements/${statementId}/suggest-matches`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function matchStatementLineApi(args: AuthArgs, lineId: string, transactionId: string): Promise<void> {
  await apiFetch<void>(`/treasury/statement-lines/${lineId}/match`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    body: { transaction_id: transactionId },
  });
}

export async function unmatchStatementLineApi(args: AuthArgs, lineId: string): Promise<void> {
  await apiFetch<void>(`/treasury/statement-lines/${lineId}/unmatch`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getTreasurySettingsApi(args: AuthArgs): Promise<TreasurySettings> {
  return apiFetch<TreasurySettings>('/treasury/settings', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateTreasurySettingsApi(args: AuthArgs, input: TreasurySettings): Promise<TreasurySettings> {
  return apiFetch<TreasurySettings>('/treasury/settings', {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}
