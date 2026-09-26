'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { listCostCentersApi, getCostCenterApi, createCostCenterApi, updateCostCenterApi, deleteCostCenterApi, dimensionalPnLApi, type CostCenter, type CreateCostCenterRequest, type UpdateCostCenterRequest, type CostCenterType, type DimensionPnLReport } from '../api';
import type { ActionResult } from '@/features/auth/types';

// ── Projects ─────────────────────────────────────────────────────






// ── Cost Centers ─────────────────────────────────────────────────

export async function listCostCentersAction(
  tenantId: string, centerType?: CostCenterType,
): Promise<ActionResult<CostCenter[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listCostCentersApi({ accessToken, tenantId }, centerType);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getCostCenterAction(
  tenantId: string, id: string,
): Promise<ActionResult<CostCenter>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getCostCenterApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createCostCenterAction(
  tenantId: string, req: CreateCostCenterRequest,
): Promise<ActionResult<CostCenter>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createCostCenterApi({ accessToken, tenantId }, req);
    revalidatePath(`/tenants/${tenantId}/accounting/cost-centers`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateCostCenterAction(
  tenantId: string, id: string, req: UpdateCostCenterRequest,
): Promise<ActionResult<CostCenter>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateCostCenterApi({ accessToken, tenantId }, id, req);
    revalidatePath(`/tenants/${tenantId}/accounting/cost-centers`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteCostCenterAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteCostCenterApi({ accessToken, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/accounting/cost-centers`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Dimensional P&L ──────────────────────────────────────────────

export async function dimensionalPnLAction(
  tenantId: string,
  fiscalYearId: string,
  dimensionTypeId: string,
  fromDate: string,
  toDate: string,
): Promise<ActionResult<DimensionPnLReport>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await dimensionalPnLApi({ accessToken, tenantId }, fiscalYearId, dimensionTypeId, fromDate, toDate);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
