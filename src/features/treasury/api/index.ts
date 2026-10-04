/** خزانه‌ی قدیمی — فقط صندوق و حساب بانکی صندوق فروشگاهی (POS) */
import { apiFetch } from "@/lib/api/client";
type AuthArgs = { accessToken: string; tenantId: string };
import type {
  CashBox, BankAccount, BankAccountType, Cheque, ChequeBook,
  ChequeDirection, ChequeStatus, TreasuryTransaction, TreasuryAccountType,
  TreasuryDirection, TreasuryMethod, InternalTransfer, BankStatement,
  TreasurySettings, MatchSuggestion,
} from '@/types/api';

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

export async function createCashBoxApi(args: AuthArgs, input: {
  code?: string; name: string; description?: string; currency_code?: string;
  ledger_account_id?: string | null; custodian_name?: string; location?: string;
  is_default?: boolean;
}): Promise<CashBox> {
  return apiFetch<CashBox>('/treasury/cash-boxes', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function getBankApi(args: AuthArgs, id: string): Promise<BankAccount> {
  return apiFetch<BankAccount>(`/treasury/banks/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getCashBoxApi(args: AuthArgs, id: string): Promise<CashBox> {
  return apiFetch<CashBox>(`/treasury/cash-boxes/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listBanksApi(args: AuthArgs, opts: { is_active?: boolean } = {}): Promise<BankAccount[]> {
  return apiFetch<BankAccount[]>('/treasury/banks', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { is_active: opts.is_active ? 'true' : undefined },
  });
}

export async function listCashBoxesApi(args: AuthArgs, opts: { is_active?: boolean } = {}): Promise<CashBox[]> {
  return apiFetch<CashBox[]>('/treasury/cash-boxes', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { is_active: opts.is_active ? 'true' : undefined },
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

export async function updateCashBoxApi(args: AuthArgs, id: string, input: {
  name: string; description?: string; ledger_account_id?: string | null;
  custodian_name?: string; location?: string; is_active: boolean; is_default: boolean;
}): Promise<CashBox> {
  return apiFetch<CashBox>(`/treasury/cash-boxes/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}
