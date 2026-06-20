'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listCurrenciesApi, listExchangeRatesApi, upsertExchangeRateApi, deleteExchangeRateApi,
  getFxSettingsApi, updateFxSettingsApi,
  getForeignBalancesApi, previewFxRevaluationApi, createFxRevaluationApi,
  listFxRevaluationsApi, getFxRevaluationApi, cancelFxRevaluationApi,
  type Currency, type ExchangeRate, type UpsertRateRequest,
  type FxSettings, type UpdateFxSettingsRequest,
  type CurrencyBalance, type FxRevaluation,
  type PreviewRevaluationRequest, type CreateRevaluationRequest,
} from '../api';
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

export async function getFxSettingsAction(
  tenantId: string,
): Promise<ActionResult<FxSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getFxSettingsApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateFxSettingsAction(
  tenantId: string, req: UpdateFxSettingsRequest,
): Promise<ActionResult<FxSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateFxSettingsApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/fx`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── FC Balances + Revaluation ────────────────────────────────────

export async function getForeignBalancesAction(
  tenantId: string, fyId: string, asOf?: string,
): Promise<ActionResult<CurrencyBalance[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getForeignBalancesApi({ accessToken, tenantId }, fyId, asOf);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function previewFxRevaluationAction(
  tenantId: string, req: PreviewRevaluationRequest,
): Promise<ActionResult<FxRevaluation>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await previewFxRevaluationApi({ accessToken, tenantId }, req);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createFxRevaluationAction(
  tenantId: string, req: CreateRevaluationRequest,
): Promise<ActionResult<{ revaluation: FxRevaluation; journal_entry_id: string; document_number: number }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createFxRevaluationApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/fx`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listFxRevaluationsAction(
  tenantId: string, fyId: string,
): Promise<ActionResult<FxRevaluation[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listFxRevaluationsApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getFxRevaluationAction(
  tenantId: string, id: string,
): Promise<ActionResult<FxRevaluation>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getFxRevaluationApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function cancelFxRevaluationAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ cancelled: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await cancelFxRevaluationApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/fx`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
