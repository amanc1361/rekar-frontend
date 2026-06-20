'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listAdjustingApi, getAdjustingApi, createAdjustingApi, updateAdjustingApi,
  deleteAdjustingApi, cancelAdjustingApi, executeAdjustingApi, reverseAdjustingApi,
  listAdjustingSchedulesApi,
  type AdjustingEntry, type AdjustmentStatus, type CreateAdjustingRequest,
  type UpdateAdjustingRequest, type AdjustmentSchedule, type AdjustingActionResult,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

export async function listAdjustingAction(
  tenantId: string, fyId: string, status?: AdjustmentStatus,
): Promise<ActionResult<AdjustingEntry[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listAdjustingApi({ accessToken, tenantId }, fyId, status);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getAdjustingAction(
  tenantId: string, id: string,
): Promise<ActionResult<AdjustingEntry>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getAdjustingApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createAdjustingAction(
  tenantId: string, req: CreateAdjustingRequest,
): Promise<ActionResult<AdjustingEntry>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createAdjustingApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/adjusting-entries`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateAdjustingAction(
  tenantId: string, id: string, req: UpdateAdjustingRequest,
): Promise<ActionResult<AdjustingEntry>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateAdjustingApi({ accessToken, tenantId }, id, req);
    revalidatePath(`/tenants/${tenantId}/accounting/adjusting-entries`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteAdjustingAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteAdjustingApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/adjusting-entries`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function cancelAdjustingAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ cancelled: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await cancelAdjustingApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/adjusting-entries`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function executeAdjustingAction(
  tenantId: string, id: string,
): Promise<ActionResult<AdjustingActionResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await executeAdjustingApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/adjusting-entries`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function reverseAdjustingAction(
  tenantId: string, id: string,
): Promise<ActionResult<AdjustingActionResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await reverseAdjustingApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/adjusting-entries`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listAdjustingSchedulesAction(
  tenantId: string, id: string,
): Promise<ActionResult<AdjustmentSchedule[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listAdjustingSchedulesApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
