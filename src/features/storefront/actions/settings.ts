'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  updateStorefrontSettingsApi,
} from '../api';
import type {
  StorefrontSettings,
  UpdateStorefrontSettingsInput,
} from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function getStorefrontSettingsAction(
  tenantId: string,
): Promise<ActionResult<StorefrontSettings>> {
  try {
    const data = await apiAuthed<StorefrontSettings>(
      '/storefront/settings',
      { tenantId },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateStorefrontSettingsAction(
  tenantId: string,
  input: UpdateStorefrontSettingsInput,
): Promise<ActionResult<StorefrontSettings>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await updateStorefrontSettingsApi(
      { accessToken, tenantId },
      input,
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
