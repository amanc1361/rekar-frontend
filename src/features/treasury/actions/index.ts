/** خزانه‌ی قدیمی — فقط صندوق و حساب بانکی صندوق فروشگاهی (POS) تا بازطراحی POS */
'use server';

import { revalidatePath } from 'next/cache';
import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import {
  createBankApi, createCashBoxApi, getBankApi, getCashBoxApi, listBanksApi, listCashBoxesApi, updateBankApi, updateCashBoxApi,
} from '../api';
import type { CashBox, BankAccount } from '@/types/api';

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
