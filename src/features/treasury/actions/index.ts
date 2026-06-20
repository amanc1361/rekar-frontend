'use server';

import { revalidatePath } from 'next/cache';
import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import {
  listCashBoxesApi, getCashBoxApi, createCashBoxApi, updateCashBoxApi, deleteCashBoxApi,
  listBanksApi, getBankApi, createBankApi, updateBankApi, deleteBankApi,
  listChequesApi, getChequeApi, createChequeApi, deleteChequeApi,
  depositChequeApi, clearChequeApi, bounceChequeApi, returnChequeToPayerApi,
  issueChequeApi, payChequeApi, bounceIssuedChequeApi, cancelChequeApi,
  listChequeBooksApi, createChequeBookApi, deleteChequeBookApi,
  listTransactionsApi, getTransactionApi, createTransactionApi, voidTransactionApi,
  listTransfersApi, getTransferApi, createTransferApi, voidTransferApi,
  listStatementsApi, getStatementApi, createStatementApi, deleteStatementApi,
  suggestStatementMatchesApi, matchStatementLineApi, unmatchStatementLineApi,
  getTreasurySettingsApi, updateTreasurySettingsApi,
  getTreasuryDashboardApi, type TreasuryDashboard,
} from '../api';
import type {
  CashBox, BankAccount, Cheque, ChequeBook, TreasuryTransaction,
  InternalTransfer, BankStatement, TreasurySettings, MatchSuggestion,
  ChequeDirection, ChequeStatus, BankAccountType,
  TreasuryAccountType, TreasuryDirection, TreasuryMethod,
} from '@/types/api';

export type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

async function withAuth<T>(
  tenantId: string,
  fn: (args: { accessToken: string; tenantId: string }) => Promise<T>
): Promise<ActionResult<T>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await fn({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Cash Box ──────────────────────────────────────

export async function listCashBoxesAction(tenantId: string, isActive = true): Promise<ActionResult<CashBox[]>> {
  return withAuth(tenantId, (args) => listCashBoxesApi(args, { is_active: isActive }));
}

export async function getTreasuryDashboardAction(tenantId: string, fiscalYearId: string): Promise<ActionResult<TreasuryDashboard>> {
  return withAuth(tenantId, (args) => getTreasuryDashboardApi(args, fiscalYearId));
}

export async function getCashBoxAction(tenantId: string, id: string): Promise<ActionResult<CashBox>> {
  return withAuth(tenantId, (args) => getCashBoxApi(args, id));
}

export async function createCashBoxAction(
  tenantId: string,
  input: Parameters<typeof createCashBoxApi>[1]
): Promise<ActionResult<CashBox>> {
  const result = await withAuth(tenantId, (args) => createCashBoxApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

export async function updateCashBoxAction(
  tenantId: string, id: string,
  input: Parameters<typeof updateCashBoxApi>[2]
): Promise<ActionResult<CashBox>> {
  const result = await withAuth(tenantId, (args) => updateCashBoxApi(args, id, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

export async function deleteCashBoxAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => deleteCashBoxApi(args, id));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

// ── Bank Account ──────────────────────────────────

export async function listBanksAction(tenantId: string, isActive = true): Promise<ActionResult<BankAccount[]>> {
  return withAuth(tenantId, (args) => listBanksApi(args, { is_active: isActive }));
}

export async function getBankAction(tenantId: string, id: string): Promise<ActionResult<BankAccount>> {
  return withAuth(tenantId, (args) => getBankApi(args, id));
}

export async function createBankAction(
  tenantId: string,
  input: Parameters<typeof createBankApi>[1]
): Promise<ActionResult<BankAccount>> {
  const result = await withAuth(tenantId, (args) => createBankApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

export async function updateBankAction(
  tenantId: string, id: string,
  input: Parameters<typeof updateBankApi>[2]
): Promise<ActionResult<BankAccount>> {
  const result = await withAuth(tenantId, (args) => updateBankApi(args, id, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

export async function deleteBankAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => deleteBankApi(args, id));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

// ── Cheques ───────────────────────────────────────

export async function listChequesAction(
  tenantId: string,
  opts: Parameters<typeof listChequesApi>[1] = {}
): Promise<ActionResult<{ data: Cheque[]; total: number; page: number; per_page: number }>> {
  return withAuth(tenantId, (args) => listChequesApi(args, opts));
}

export async function getChequeAction(tenantId: string, id: string): Promise<ActionResult<Cheque>> {
  return withAuth(tenantId, (args) => getChequeApi(args, id));
}

export async function createChequeAction(
  tenantId: string,
  input: Parameters<typeof createChequeApi>[1]
): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => createChequeApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function deleteChequeAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => deleteChequeApi(args, id));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function depositChequeAction(
  tenantId: string, id: string,
  input: { bank_account_id: string; fiscal_year_id: string; deposit_date: string }
): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => depositChequeApi(args, id, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function clearChequeAction(tenantId: string, id: string, clearedDate: string): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => clearChequeApi(args, id, clearedDate));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function bounceChequeAction(
  tenantId: string, id: string,
  input: { customer_account_id: string; fiscal_year_id: string; bounced_date: string; reason: string }
): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => bounceChequeApi(args, id, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function returnChequeToPayerAction(tenantId: string, id: string, reason: string): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => returnChequeToPayerApi(args, id, reason));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function issueChequeAction(tenantId: string, id: string): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => issueChequeApi(args, id));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function payChequeAction(tenantId: string, id: string, paidDate: string): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => payChequeApi(args, id, paidDate));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function bounceIssuedChequeAction(
  tenantId: string, id: string,
  input: { bounced_date: string; reason: string }
): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => bounceIssuedChequeApi(args, id, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

export async function cancelChequeAction(tenantId: string, id: string, reason: string): Promise<ActionResult<Cheque>> {
  const result = await withAuth(tenantId, (args) => cancelChequeApi(args, id, reason));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
  return result;
}

// ── Cheque Books ────────────────────────────────

export async function listChequeBooksAction(tenantId: string, bankId: string): Promise<ActionResult<ChequeBook[]>> {
  return withAuth(tenantId, (args) => listChequeBooksApi(args, bankId));
}

export async function createChequeBookAction(
  tenantId: string,
  input: Parameters<typeof createChequeBookApi>[1]
): Promise<ActionResult<ChequeBook>> {
  const result = await withAuth(tenantId, (args) => createChequeBookApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

export async function deleteChequeBookAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => deleteChequeBookApi(args, id));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

// ── Transactions ─────────────────────────────────

export async function listTransactionsAction(
  tenantId: string,
  opts: Parameters<typeof listTransactionsApi>[1] = {}
): Promise<ActionResult<{ data: TreasuryTransaction[]; total: number; page: number; per_page: number }>> {
  return withAuth(tenantId, (args) => listTransactionsApi(args, opts));
}

export async function getTransactionAction(tenantId: string, id: string): Promise<ActionResult<TreasuryTransaction>> {
  return withAuth(tenantId, (args) => getTransactionApi(args, id));
}

export async function createTransactionAction(
  tenantId: string,
  input: Parameters<typeof createTransactionApi>[1]
): Promise<ActionResult<TreasuryTransaction>> {
  const result = await withAuth(tenantId, (args) => createTransactionApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

export async function voidTransactionAction(tenantId: string, id: string, reason: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => voidTransactionApi(args, id, reason));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

// ── Transfers ────────────────────────────────────

export async function listTransfersAction(
  tenantId: string,
  opts: Parameters<typeof listTransfersApi>[1] = {}
): Promise<ActionResult<{ data: InternalTransfer[]; total: number; page: number; per_page: number }>> {
  return withAuth(tenantId, (args) => listTransfersApi(args, opts));
}

export async function getTransferAction(tenantId: string, id: string): Promise<ActionResult<InternalTransfer>> {
  return withAuth(tenantId, (args) => getTransferApi(args, id));
}

export async function createTransferAction(
  tenantId: string,
  input: Parameters<typeof createTransferApi>[1]
): Promise<ActionResult<InternalTransfer>> {
  const result = await withAuth(tenantId, (args) => createTransferApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

export async function voidTransferAction(tenantId: string, id: string, reason: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => voidTransferApi(args, id, reason));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury`);
  return result;
}

// ── Statements ───────────────────────────────────

export async function listStatementsAction(tenantId: string, bankId: string): Promise<ActionResult<BankStatement[]>> {
  return withAuth(tenantId, (args) => listStatementsApi(args, bankId));
}

export async function getStatementAction(tenantId: string, id: string): Promise<ActionResult<BankStatement>> {
  return withAuth(tenantId, (args) => getStatementApi(args, id));
}

export async function createStatementAction(
  tenantId: string,
  input: Parameters<typeof createStatementApi>[1]
): Promise<ActionResult<BankStatement>> {
  const result = await withAuth(tenantId, (args) => createStatementApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/reconciliation`);
  return result;
}

export async function deleteStatementAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => deleteStatementApi(args, id));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/reconciliation`);
  return result;
}

export async function suggestStatementMatchesAction(tenantId: string, statementId: string): Promise<ActionResult<MatchSuggestion[]>> {
  return withAuth(tenantId, (args) => suggestStatementMatchesApi(args, statementId));
}

export async function matchStatementLineAction(tenantId: string, lineId: string, transactionId: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => matchStatementLineApi(args, lineId, transactionId));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/reconciliation`);
  return result;
}

export async function unmatchStatementLineAction(tenantId: string, lineId: string): Promise<ActionResult<void>> {
  const result = await withAuth(tenantId, (args) => unmatchStatementLineApi(args, lineId));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/reconciliation`);
  return result;
}

// ── Settings ─────────────────────────────────────

export async function getTreasurySettingsAction(tenantId: string): Promise<ActionResult<TreasurySettings>> {
  return withAuth(tenantId, (args) => getTreasurySettingsApi(args));
}

export async function updateTreasurySettingsAction(
  tenantId: string,
  input: TreasurySettings
): Promise<ActionResult<TreasurySettings>> {
  const result = await withAuth(tenantId, (args) => updateTreasurySettingsApi(args, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/treasury/settings`);
  return result;
}
