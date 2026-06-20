'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { getDashboardApi, type DashboardSnapshot } from '../api';
import type { ActionResult } from '@/features/auth/types';

export async function getDashboardAction(
  tenantId: string, fiscalYearId: string, asOf?: string,
): Promise<ActionResult<DashboardSnapshot>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getDashboardApi({ accessToken, tenantId }, fiscalYearId, asOf);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
