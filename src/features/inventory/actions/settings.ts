'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  getInventorySettingsApi, updateInventorySettingsApi,
  type UpdateSettingsInput,
} from '../api';
import type { InventorySettings } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function getInventorySettingsAction(tenantId: string): Promise<ActionResult<InventorySettings>> {
  try {
    const data = await apiAuthed<InventorySettings>('/inventory/settings', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateInventorySettingsAction(
  tenantId: string,
  input: UpdateSettingsInput
): Promise<ActionResult<InventorySettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateInventorySettingsApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
