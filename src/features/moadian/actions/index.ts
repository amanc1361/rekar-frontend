'use server';

import { revalidatePath } from 'next/cache';
import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import {
  getMoadianConfigApi, saveMoadianConfigApi,
  submitSalesDocApi, getSubmissionBySalesDocApi,
  listSubmissionsApi, getSubmissionApi, inquireSubmissionApi,
  getSeasonalReportApi, getVATReturnApi,
} from '../api';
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

export async function getMoadianConfigAction(tenantId: string): Promise<ActionResult<MoadianConfig>> {
  return withAuth(tenantId, (a) => getMoadianConfigApi(a));
}

export async function saveMoadianConfigAction(
  tenantId: string,
  input: Parameters<typeof saveMoadianConfigApi>[1]
): Promise<ActionResult<MoadianConfig>> {
  const result = await withAuth(tenantId, (a) => saveMoadianConfigApi(a, input));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/sales`);
  return result;
}

export async function submitSalesDocAction(
  tenantId: string, salesDocId: string
): Promise<ActionResult<MoadianSubmission>> {
  const result = await withAuth(tenantId, (a) => submitSalesDocApi(a, salesDocId));
  if (result.status === 'success') {
    revalidatePath(`/tenants/${tenantId}/sales/documents/${salesDocId}`);
    revalidatePath(`/tenants/${tenantId}/sales/moadian`);
  }
  return result;
}

export async function getSubmissionBySalesDocAction(
  tenantId: string, salesDocId: string
): Promise<ActionResult<MoadianSubmission | null>> {
  return withAuth(tenantId, (a) => getSubmissionBySalesDocApi(a, salesDocId));
}

export async function listSubmissionsAction(
  tenantId: string,
  opts: { status?: MoadianSubmissionStatus; page?: number; per_page?: number } = {}
): Promise<ActionResult<{ data: MoadianSubmission[]; total: number; page: number; per_page: number }>> {
  return withAuth(tenantId, (a) => listSubmissionsApi(a, opts));
}

export async function getSubmissionAction(tenantId: string, id: string): Promise<ActionResult<MoadianSubmission>> {
  return withAuth(tenantId, (a) => getSubmissionApi(a, id));
}

export async function inquireSubmissionAction(tenantId: string, id: string): Promise<ActionResult<MoadianSubmission>> {
  const result = await withAuth(tenantId, (a) => inquireSubmissionApi(a, id));
  if (result.status === 'success') revalidatePath(`/tenants/${tenantId}/sales/moadian`);
  return result;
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
