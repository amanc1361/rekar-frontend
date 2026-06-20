'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import type {
  AssetCategory, CreateCategoryInput, UpdateCategoryInput,
  Asset, CreateAssetInput, UpdateAssetInput, AssetStatus, ListResult,
} from '../types';
import {
  listCategoriesApi, getCategoryApi, createCategoryApi, updateCategoryApi,
  deleteCategoryApi, seedDefaultCategoriesApi,
  listAssetsApi, getAssetApi, createAssetApi, updateAssetApi,
  changeAssetStatusApi, deleteAssetApi,
} from '../api';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function withAuth<T>(fn: (token: string) => Promise<T>): Promise<R<T>> {
  const token = await getAccessToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await fn(token) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Categories ───────────────────────────────────────────────────

export async function listCategoriesAction(
  tenantId: string,
  query?: { only_active?: boolean; search?: string },
): Promise<R<AssetCategory[]>> {
  return withAuth((t) => listCategoriesApi(t, tenantId, query));
}

export async function getCategoryAction(tenantId: string, id: string): Promise<R<AssetCategory>> {
  return withAuth((t) => getCategoryApi(t, tenantId, id));
}

export async function createCategoryAction(tenantId: string, input: CreateCategoryInput): Promise<R<AssetCategory>> {
  return withAuth((t) => createCategoryApi(t, tenantId, input));
}

export async function updateCategoryAction(tenantId: string, id: string, input: UpdateCategoryInput): Promise<R<AssetCategory>> {
  return withAuth((t) => updateCategoryApi(t, tenantId, id, input));
}

export async function deleteCategoryAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteCategoryApi(t, tenantId, id));
}

export async function seedDefaultCategoriesAction(tenantId: string): Promise<R<{ created: number }>> {
  return withAuth((t) => seedDefaultCategoriesApi(t, tenantId));
}

// ── Assets ───────────────────────────────────────────────────────

export async function listAssetsAction(
  tenantId: string,
  query?: { category_id?: string; status?: AssetStatus; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<Asset>>> {
  return withAuth((t) => listAssetsApi(t, tenantId, query));
}

export async function getAssetAction(tenantId: string, id: string): Promise<R<Asset>> {
  return withAuth((t) => getAssetApi(t, tenantId, id));
}

export async function createAssetAction(tenantId: string, input: CreateAssetInput): Promise<R<Asset>> {
  return withAuth((t) => createAssetApi(t, tenantId, input));
}

export async function updateAssetAction(tenantId: string, id: string, input: UpdateAssetInput): Promise<R<Asset>> {
  return withAuth((t) => updateAssetApi(t, tenantId, id, input));
}

export async function changeAssetStatusAction(tenantId: string, id: string, status: AssetStatus): Promise<R<{ status: string }>> {
  return withAuth((t) => changeAssetStatusApi(t, tenantId, id, status));
}

export async function deleteAssetAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteAssetApi(t, tenantId, id));
}

// ── Depreciation ─────────────────────────────────────────────────

import type {
  DepreciationPeriod, CreateDepPeriodInput, DepreciationLine,
  BatchCalcResult, AssetSchedule, DepreciationPeriodStatus,
} from '../types';
import {
  listDepPeriodsApi, getDepPeriodApi, createDepPeriodApi, deleteDepPeriodApi,
  batchCalculateApi, finalizeDepPeriodApi, reopenDepPeriodApi,
  listDepLinesApi, listAssetDepHistoryApi, annualScheduleApi,
} from '../api';

export async function listDepPeriodsAction(
  tenantId: string,
  query?: { year?: number; status?: DepreciationPeriodStatus; page?: number; per_page?: number },
): Promise<R<ListResult<DepreciationPeriod>>> {
  return withAuth((t) => listDepPeriodsApi(t, tenantId, query));
}

export async function getDepPeriodAction(tenantId: string, id: string): Promise<R<DepreciationPeriod>> {
  return withAuth((t) => getDepPeriodApi(t, tenantId, id));
}

export async function createDepPeriodAction(tenantId: string, input: CreateDepPeriodInput): Promise<R<DepreciationPeriod>> {
  return withAuth((t) => createDepPeriodApi(t, tenantId, input));
}

export async function deleteDepPeriodAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteDepPeriodApi(t, tenantId, id));
}

export async function batchCalculateAction(tenantId: string, id: string): Promise<R<BatchCalcResult>> {
  return withAuth((t) => batchCalculateApi(t, tenantId, id));
}

export async function finalizeDepPeriodAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => finalizeDepPeriodApi(t, tenantId, id));
}

export async function reopenDepPeriodAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => reopenDepPeriodApi(t, tenantId, id));
}

export async function listDepLinesAction(tenantId: string, periodId: string): Promise<R<DepreciationLine[]>> {
  return withAuth((t) => listDepLinesApi(t, tenantId, periodId));
}

export async function listAssetDepHistoryAction(tenantId: string, assetId: string): Promise<R<DepreciationLine[]>> {
  return withAuth((t) => listAssetDepHistoryApi(t, tenantId, assetId));
}

export async function annualScheduleAction(tenantId: string, months?: number): Promise<R<AssetSchedule[]>> {
  return withAuth((t) => annualScheduleApi(t, tenantId, months));
}

// ── Disposals + Maintenance + Reports ───────────────────────────

import type {
  Disposal, CreateDisposalInput, DisposalType,
  Maintenance, CreateMaintenanceInput, MaintenanceType,
  AssetRegisterRow, AssetAgingBucket, DisposalSummaryResult,
} from '../types';
import {
  listDisposalsApi, getDisposalApi, createDisposalApi, listAssetDisposalsApi,
  listMaintenanceApi, getMaintenanceApi, createMaintenanceApi, deleteMaintenanceApi, listAssetMaintenanceApi,
  reportAssetRegisterApi, reportAssetAgingApi, reportDisposalSummaryApi,
} from '../api';

export async function listDisposalsAction(
  tenantId: string,
  query?: { asset_id?: string; type?: DisposalType; page?: number; per_page?: number },
): Promise<R<ListResult<Disposal>>> {
  return withAuth((t) => listDisposalsApi(t, tenantId, query));
}

export async function getDisposalAction(tenantId: string, id: string): Promise<R<Disposal>> {
  return withAuth((t) => getDisposalApi(t, tenantId, id));
}

export async function createDisposalAction(tenantId: string, input: CreateDisposalInput): Promise<R<Disposal>> {
  return withAuth((t) => createDisposalApi(t, tenantId, input));
}

export async function listAssetDisposalsAction(tenantId: string, assetId: string): Promise<R<Disposal[]>> {
  return withAuth((t) => listAssetDisposalsApi(t, tenantId, assetId));
}

export async function listMaintenanceAction(
  tenantId: string,
  query?: { asset_id?: string; type?: MaintenanceType; page?: number; per_page?: number },
): Promise<R<ListResult<Maintenance>>> {
  return withAuth((t) => listMaintenanceApi(t, tenantId, query));
}

export async function getMaintenanceAction(tenantId: string, id: string): Promise<R<Maintenance>> {
  return withAuth((t) => getMaintenanceApi(t, tenantId, id));
}

export async function createMaintenanceAction(tenantId: string, input: CreateMaintenanceInput): Promise<R<Maintenance>> {
  return withAuth((t) => createMaintenanceApi(t, tenantId, input));
}

export async function deleteMaintenanceAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteMaintenanceApi(t, tenantId, id));
}

export async function listAssetMaintenanceAction(tenantId: string, assetId: string): Promise<R<Maintenance[]>> {
  return withAuth((t) => listAssetMaintenanceApi(t, tenantId, assetId));
}

export async function reportAssetRegisterAction(
  tenantId: string,
  query?: { category_id?: string; status?: import('../types').AssetStatus },
): Promise<R<AssetRegisterRow[]>> {
  return withAuth((t) => reportAssetRegisterApi(t, tenantId, query));
}

export async function reportAssetAgingAction(tenantId: string): Promise<R<AssetAgingBucket[]>> {
  return withAuth((t) => reportAssetAgingApi(t, tenantId));
}

export async function reportDisposalSummaryAction(
  tenantId: string,
  query?: { start_date?: string; end_date?: string },
): Promise<R<DisposalSummaryResult>> {
  return withAuth((t) => reportDisposalSummaryApi(t, tenantId, query));
}
