'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { listCurrenciesApi, listExchangeRatesApi, upsertExchangeRateApi, deleteExchangeRateApi, type Currency, type ExchangeRate, type UpsertRateRequest, type UpdateFxSettingsRequest, type PreviewRevaluationRequest, type CreateRevaluationRequest } from '../api';
import type { ActionResult } from '@/features/auth/types';

// ── Currencies ───────────────────────────────────────────────────

export async function listCurrenciesAction(
  tenantId: string, scope?: 'tenant' | 'all',
): Promise<ActionResult<Currency[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listCurrenciesApi({ accessToken, tenantId }, scope);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Exchange Rates ───────────────────────────────────────────────

export async function listExchangeRatesAction(
  tenantId: string,
  params?: { from?: string; to?: string; fromDate?: string; toDate?: string },
): Promise<ActionResult<ExchangeRate[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listExchangeRatesApi({ accessToken, tenantId }, params);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function upsertExchangeRateAction(
  tenantId: string, req: UpsertRateRequest,
): Promise<ActionResult<{ saved: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await upsertExchangeRateApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/currencies`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteExchangeRateAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteExchangeRateApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/currencies`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── FX Settings ──────────────────────────────────────────────────



// ── FC Balances + Revaluation ────────────────────────────────────






