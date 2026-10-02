'use server';

import { revalidatePath } from 'next/cache';
import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import { getSeasonalReportApi, getVATReturnApi } from '../api';
import type {
  MoadianConfig, MoadianSubmission, MoadianSubmissionStatus,
  MoadianSeasonalReport, MoadianVATReturn,
} from '@/types/api';

export type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

async function withAuth<T>(
  tenantId: string,
  fn: (args: { accessToken: string; tenantId: string }) => Promise<T>
): Promise<ActionResult<T>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await fn({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}








export async function getSeasonalReportAction(
  tenantId: string, year: number, quarter: number
): Promise<ActionResult<MoadianSeasonalReport>> {
  return withAuth(tenantId, (a) => getSeasonalReportApi(a, year, quarter));
}

export async function getVATReturnAction(
  tenantId: string, year: number, quarter: number
): Promise<ActionResult<MoadianVATReturn>> {
  return withAuth(tenantId, (a) => getVATReturnApi(a, year, quarter));
}
