'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listBankAccountsApi, getBankAccountApi, createBankAccountApi,
  updateBankAccountApi, deleteBankAccountApi,
  listBankStatementsApi, getBankStatementApi, createBankStatementApi, deleteBankStatementApi,
  listBankTransactionsApi, ignoreBankTransactionApi,
  listMatchesForTxApi, createMatchApi, deleteMatchApi,
  suggestMatchesApi, listUnmatchedLedgerLinesApi,
  reconcileApi, listReconciliationsApi,
  type BankAccount, type CreateBankAccountRequest, type UpdateBankAccountRequest,
  type BankStatement, type CreateStatementRequest,
  type BankTransaction, type BankMatchStatus,
  type BankMatch, type CreateMatchRequest,
  type MatchSuggestion, type UnmatchedLedgerLine,
  type BankReconciliation, type ReconcileRequest,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

// ── Bank Accounts ────────────────────────────────────────────────

export async function listBankAccountsAction(
  tenantId: string,
): Promise<ActionResult<BankAccount[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listBankAccountsApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getBankAccountAction(
  tenantId: string, id: string,
): Promise<ActionResult<BankAccount>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getBankAccountApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createBankAccountAction(
  tenantId: string, req: CreateBankAccountRequest,
): Promise<ActionResult<BankAccount>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createBankAccountApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/bank-accounts`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateBankAccountAction(
  tenantId: string, id: string, req: UpdateBankAccountRequest,
): Promise<ActionResult<BankAccount>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateBankAccountApi({ accessToken, tenantId }, id, req);
    revalidatePath(`/tenants/${tenantId}/accounting/bank-accounts`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteBankAccountAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteBankAccountApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/bank-accounts`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Statements ───────────────────────────────────────────────────

export async function listBankStatementsAction(
  tenantId: string, bankAccountId: string,
): Promise<ActionResult<BankStatement[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listBankStatementsApi({ accessToken, tenantId }, bankAccountId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getBankStatementAction(
  tenantId: string, id: string,
): Promise<ActionResult<BankStatement>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getBankStatementApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createBankStatementAction(
  tenantId: string, req: CreateStatementRequest,
): Promise<ActionResult<BankStatement>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createBankStatementApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/bank-accounts`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteBankStatementAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteBankStatementApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/bank-accounts`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Transactions ─────────────────────────────────────────────────

export async function listBankTransactionsAction(
  tenantId: string, statementId: string, status?: BankMatchStatus,
): Promise<ActionResult<BankTransaction[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listBankTransactionsApi({ accessToken, tenantId }, statementId, status);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function ignoreBankTransactionAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ ignored: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await ignoreBankTransactionApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Matches ──────────────────────────────────────────────────────

export async function listMatchesForTxAction(
  tenantId: string, txId: string,
): Promise<ActionResult<BankMatch[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listMatchesForTxApi({ accessToken, tenantId }, txId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createMatchAction(
  tenantId: string, req: CreateMatchRequest,
): Promise<ActionResult<BankMatch>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createMatchApi({ accessToken, tenantId }, req);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteMatchAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteMatchApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Suggestions ──────────────────────────────────────────────────

export async function suggestMatchesAction(
  tenantId: string, txId: string,
): Promise<ActionResult<MatchSuggestion[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await suggestMatchesApi({ accessToken, tenantId }, txId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listUnmatchedLedgerLinesAction(
  tenantId: string, bankAccountId: string, fromDate: string, toDate: string,
): Promise<ActionResult<UnmatchedLedgerLine[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listUnmatchedLedgerLinesApi({ accessToken, tenantId }, bankAccountId, fromDate, toDate);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Reconciliation ───────────────────────────────────────────────

export async function reconcileAction(
  tenantId: string, req: ReconcileRequest,
): Promise<ActionResult<BankReconciliation>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await reconcileApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/bank-accounts`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listReconciliationsAction(
  tenantId: string, bankAccountId: string,
): Promise<ActionResult<BankReconciliation[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listReconciliationsApi({ accessToken, tenantId }, bankAccountId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
