'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listBudgetsApi, getBudgetApi, upsertBudgetApi, deleteBudgetApi,
  getVarianceReportApi,
  type AccountBudget, type UpsertBudgetRequest, type VarianceReport,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

export async function listBudgetsAction(
  tenantId: string, fyId: string,
): Promise<ActionResult<AccountBudget[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listBudgetsApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getBudgetAction(
  tenantId: string, id: string,
): Promise<ActionResult<AccountBudget>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getBudgetApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function upsertBudgetAction(
  tenantId: string, req: UpsertBudgetRequest,
): Promise<ActionResult<AccountBudget>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await upsertBudgetApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/budgets`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteBudgetAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteBudgetApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/budgets`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getVarianceReportAction(
  tenantId: string,
  fyId: string,
  asOf?: string,
  accountType?: 'revenue' | 'expense',
): Promise<ActionResult<VarianceReport>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getVarianceReportApi({ accessToken, tenantId }, fyId, asOf, accountType);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
