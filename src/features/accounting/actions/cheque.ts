'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listChequesApi, getChequeApi, createChequeApi, updateChequeApi, deleteChequeApi,
  listChequeEventsApi, getChequeStatsApi, getChequeCalendarApi,
  getChequeSettingsApi, updateChequeSettingsApi,
  depositChequeApi, clearChequeApi, bounceChequeApi, endorseChequeApi, cancelChequeApi,
  type Cheque, type CreateChequeRequest, type UpdateChequeRequest, type ChequeListFilters,
  type ChequeEvent, type ChequeStats, type ChequeSettings, type ChequeOperationResponse,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

const revalidate = (tenantId: string) => {
  revalidatePath(`/tenants/${tenantId}/treasury/cheques`);
};

// ── CRUD ────────────────────────────────────────────────────────

export async function listChequesAction(
  tenantId: string, filters?: ChequeListFilters,
): Promise<ActionResult<Cheque[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listChequesApi({ accessToken, tenantId }, filters);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getChequeAction(
  tenantId: string, id: string,
): Promise<ActionResult<Cheque>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getChequeApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createChequeAction(
  tenantId: string, req: CreateChequeRequest,
): Promise<ActionResult<Cheque>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createChequeApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateChequeAction(
  tenantId: string, id: string, req: UpdateChequeRequest,
): Promise<ActionResult<Cheque>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateChequeApi({ accessToken, tenantId }, id, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteChequeAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteChequeApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Events / Stats / Calendar ───────────────────────────────────

export async function listChequeEventsAction(
  tenantId: string, chequeId: string,
): Promise<ActionResult<ChequeEvent[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listChequeEventsApi({ accessToken, tenantId }, chequeId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getChequeStatsAction(
  tenantId: string,
): Promise<ActionResult<ChequeStats>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getChequeStatsApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getChequeCalendarAction(
  tenantId: string, from: string, to: string,
): Promise<ActionResult<Cheque[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getChequeCalendarApi({ accessToken, tenantId }, from, to);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Settings ────────────────────────────────────────────────────

export async function getChequeSettingsAction(
  tenantId: string,
): Promise<ActionResult<ChequeSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getChequeSettingsApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateChequeSettingsAction(
  tenantId: string, req: ChequeSettings,
): Promise<ActionResult<ChequeSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateChequeSettingsApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Operations ──────────────────────────────────────────────────

export async function depositChequeAction(
  tenantId: string, id: string, bankAccountId: string, eventDate: string,
): Promise<ActionResult<ChequeOperationResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await depositChequeApi({ accessToken, tenantId }, id, bankAccountId, eventDate);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function clearChequeAction(
  tenantId: string, id: string, bankAccountId: string, eventDate: string,
): Promise<ActionResult<ChequeOperationResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await clearChequeApi({ accessToken, tenantId }, id, bankAccountId, eventDate);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function bounceChequeAction(
  tenantId: string, id: string, reason: string, feeAmount: string, eventDate: string,
): Promise<ActionResult<ChequeOperationResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await bounceChequeApi({ accessToken, tenantId }, id, reason, feeAmount, eventDate);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function endorseChequeAction(
  tenantId: string, id: string, counterpartyId: string, eventDate: string,
): Promise<ActionResult<ChequeOperationResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await endorseChequeApi({ accessToken, tenantId }, id, counterpartyId, eventDate);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function cancelChequeAction(
  tenantId: string, id: string, reason: string, eventDate: string,
): Promise<ActionResult<ChequeOperationResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await cancelChequeApi({ accessToken, tenantId }, id, reason, eventDate);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
