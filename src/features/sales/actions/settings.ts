'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  updateSalesSettingsApi, type UpdateSalesSettingsInput,
} from '../api';
import type { SalesSettings } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function getSalesSettingsAction(tenantId: string): Promise<ActionResult<SalesSettings>> {
  try {
    const data = await apiAuthed<SalesSettings>('/sales/settings', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateSalesSettingsAction(tenantId: string, input: UpdateSalesSettingsInput): Promise<ActionResult<SalesSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateSalesSettingsApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
