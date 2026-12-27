'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createWarehouseApi, updateWarehouseApi, deleteWarehouseApi, setDefaultWarehouseApi,
} from '../api';
import type { Warehouse } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listWarehousesAction(tenantId: string): Promise<ActionResult<Warehouse[]>> {
  try {
    const data = await apiAuthed<Warehouse[]>('/inventory/warehouses', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getWarehouseAction(tenantId: string, id: string): Promise<ActionResult<Warehouse>> {
  try {
    const data = await apiAuthed<Warehouse>(`/inventory/warehouses/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createWarehouseAction(
  tenantId: string,
  /** code خالی = کد خودکار */
  input: { code?: string; name: string; description?: string; address?: string; keeper_name?: string; phone?: string; is_default: boolean; sale_blocked?: boolean }
): Promise<ActionResult<Warehouse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createWarehouseApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateWarehouseAction(
  tenantId: string, id: string,
  input: { code: string; name: string; description?: string; address?: string; keeper_name?: string; phone?: string; is_active: boolean; sale_blocked?: boolean }
): Promise<ActionResult<Warehouse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateWarehouseApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteWarehouseAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteWarehouseApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function setDefaultWarehouseAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await setDefaultWarehouseApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** کد پیشنهادی انبار تازه (بزرگ‌ترین کد عددی + ۱) */
export async function nextWarehouseCodeAction(tenantId: string): Promise<string> {
  try {
    const d = await apiAuthed<{ code: string }>('/inventory/warehouses/next-code', { tenantId });
    return d.code;
  } catch {
    return '';
  }
}
