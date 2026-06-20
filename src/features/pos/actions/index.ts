'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listDevicesApi, getDeviceApi, createDeviceApi, updateDeviceApi, deleteDeviceApi,
  listTransactionsApi, getTransactionApi, createTransactionApi, updateTransactionApi,
  deleteTransactionApi, reverseTransactionApi,
  listSettlementsApi, getSettlementApi, listSettlementItemsApi,
  createSettlementApi, deleteSettlementApi,
  getSettingsApi, updateSettingsApi,
  getStatsApi, getDailySummaryApi,
  type POSDevice, type CreateDeviceRequest,
  type POSTransaction, type CreateTransactionRequest, type ListTxFilters, type ListTxResponse,
  type POSSettlement, type CreateSettlementRequest, type ListSettlementsFilters, type ListSettlementsResponse,
  type SettlementItem, type POSSettings, type POSStats, type DailySummary,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

const revalidate = (tenantId: string) => {
  revalidatePath(`/tenants/${tenantId}/treasury/pos`, 'layout');
};

// ── Devices ─────────────────────────────────────────────────────

export async function listDevicesAction(
  tenantId: string, onlyActive?: boolean,
): Promise<ActionResult<POSDevice[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listDevicesApi({ accessToken, tenantId }, onlyActive);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getDeviceAction(
  tenantId: string, id: string,
): Promise<ActionResult<POSDevice>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getDeviceApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createDeviceAction(
  tenantId: string, req: CreateDeviceRequest,
): Promise<ActionResult<POSDevice>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createDeviceApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateDeviceAction(
  tenantId: string, id: string, req: CreateDeviceRequest,
): Promise<ActionResult<POSDevice>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateDeviceApi({ accessToken, tenantId }, id, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteDeviceAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteDeviceApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Transactions ────────────────────────────────────────────────

export async function listTransactionsAction(
  tenantId: string, filters?: ListTxFilters,
): Promise<ActionResult<ListTxResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listTransactionsApi({ accessToken, tenantId }, filters);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getTransactionAction(
  tenantId: string, id: string,
): Promise<ActionResult<POSTransaction>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getTransactionApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createTransactionAction(
  tenantId: string, req: CreateTransactionRequest,
): Promise<ActionResult<POSTransaction>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createTransactionApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateTransactionAction(
  tenantId: string, id: string, req: CreateTransactionRequest,
): Promise<ActionResult<POSTransaction>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateTransactionApi({ accessToken, tenantId }, id, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteTransactionAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteTransactionApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function reverseTransactionAction(
  tenantId: string, id: string, reason: string, eventDate: string,
): Promise<ActionResult<POSTransaction>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await reverseTransactionApi({ accessToken, tenantId }, id, reason, eventDate);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Settlements ─────────────────────────────────────────────────

export async function listSettlementsAction(
  tenantId: string, filters?: ListSettlementsFilters,
): Promise<ActionResult<ListSettlementsResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listSettlementsApi({ accessToken, tenantId }, filters);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getSettlementAction(
  tenantId: string, id: string,
): Promise<ActionResult<POSSettlement>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getSettlementApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listSettlementItemsAction(
  tenantId: string, id: string,
): Promise<ActionResult<SettlementItem[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listSettlementItemsApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createSettlementAction(
  tenantId: string, req: CreateSettlementRequest,
): Promise<ActionResult<POSSettlement>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createSettlementApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteSettlementAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteSettlementApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Settings & Stats ────────────────────────────────────────────

export async function getSettingsAction(
  tenantId: string,
): Promise<ActionResult<POSSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getSettingsApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateSettingsAction(
  tenantId: string, req: POSSettings,
): Promise<ActionResult<POSSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateSettingsApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getStatsAction(
  tenantId: string,
): Promise<ActionResult<POSStats>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getStatsApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getDailySummaryAction(
  tenantId: string, from?: string, to?: string,
): Promise<ActionResult<DailySummary[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getDailySummaryApi({ accessToken, tenantId }, from, to);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
