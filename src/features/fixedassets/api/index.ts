import { apiFetch } from '@/lib/api';
import type {
  AssetCategory, CreateCategoryInput, UpdateCategoryInput,
  Asset, CreateAssetInput, UpdateAssetInput, AssetStatus, ListResult,
} from '../types';

// ── Categories ───────────────────────────────────────────────────

export function listCategoriesApi(
  accessToken: string,
  tenantId: string,
  query?: { only_active?: boolean; search?: string },
) {
  const q: Record<string, string | undefined> = {};
  if (query?.only_active) q.only_active = 'true';
  if (query?.search) q.search = query.search;
  return apiFetch<AssetCategory[]>('/fixed-assets/categories', { accessToken, tenantId, query: q });
}

export function getCategoryApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<AssetCategory>(`/fixed-assets/categories/${id}`, { accessToken, tenantId });
}

export function createCategoryApi(accessToken: string, tenantId: string, input: CreateCategoryInput) {
  return apiFetch<AssetCategory>('/fixed-assets/categories', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function updateCategoryApi(accessToken: string, tenantId: string, id: string, input: UpdateCategoryInput) {
  return apiFetch<AssetCategory>(`/fixed-assets/categories/${id}`, {
    accessToken, tenantId, method: 'PUT', body: input,
  });
}

export function deleteCategoryApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/fixed-assets/categories/${id}`, {
    accessToken, tenantId, method: 'DELETE',
  });
}

export function seedDefaultCategoriesApi(accessToken: string, tenantId: string) {
  return apiFetch<{ created: number }>('/fixed-assets/categories/seed-defaults', {
    accessToken, tenantId, method: 'POST',
  });
}

// ── Assets ───────────────────────────────────────────────────────

export function listAssetsApi(
  accessToken: string,
  tenantId: string,
  query?: { category_id?: string; status?: AssetStatus; search?: string; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.category_id) q.category_id = query.category_id;
  if (query?.status) q.status = query.status;
  if (query?.search) q.search = query.search;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<Asset>>('/fixed-assets/assets', { accessToken, tenantId, query: q });
}

export function getAssetApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<Asset>(`/fixed-assets/assets/${id}`, { accessToken, tenantId });
}

export function createAssetApi(accessToken: string, tenantId: string, input: CreateAssetInput) {
  return apiFetch<Asset>('/fixed-assets/assets', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function updateAssetApi(accessToken: string, tenantId: string, id: string, input: UpdateAssetInput) {
  return apiFetch<Asset>(`/fixed-assets/assets/${id}`, {
    accessToken, tenantId, method: 'PUT', body: input,
  });
}

export function changeAssetStatusApi(accessToken: string, tenantId: string, id: string, status: AssetStatus) {
  return apiFetch<{ status: string }>(`/fixed-assets/assets/${id}/status`, {
    accessToken, tenantId, method: 'POST', body: { status },
  });
}

export function deleteAssetApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/fixed-assets/assets/${id}`, {
    accessToken, tenantId, method: 'DELETE',
  });
}

// ── Depreciation Periods ─────────────────────────────────────────

import type {
  DepreciationPeriod, CreateDepPeriodInput, DepreciationLine,
  BatchCalcResult, AssetSchedule, DepreciationPeriodStatus,
} from '../types';

export function listDepPeriodsApi(
  accessToken: string,
  tenantId: string,
  query?: { year?: number; status?: DepreciationPeriodStatus; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.year) q.year = query.year;
  if (query?.status) q.status = query.status;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<DepreciationPeriod>>('/fixed-assets/dep-periods', { accessToken, tenantId, query: q });
}

export function getDepPeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<DepreciationPeriod>(`/fixed-assets/dep-periods/${id}`, { accessToken, tenantId });
}

export function createDepPeriodApi(accessToken: string, tenantId: string, input: CreateDepPeriodInput) {
  return apiFetch<DepreciationPeriod>('/fixed-assets/dep-periods', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function deleteDepPeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/fixed-assets/dep-periods/${id}`, {
    accessToken, tenantId, method: 'DELETE',
  });
}

export function batchCalculateApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<BatchCalcResult>(`/fixed-assets/dep-periods/${id}/calculate`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function finalizeDepPeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/fixed-assets/dep-periods/${id}/finalize`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function reopenDepPeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/fixed-assets/dep-periods/${id}/reopen`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function listDepLinesApi(accessToken: string, tenantId: string, periodId: string) {
  return apiFetch<DepreciationLine[]>(`/fixed-assets/dep-periods/${periodId}/lines`, {
    accessToken, tenantId,
  });
}

export function listAssetDepHistoryApi(accessToken: string, tenantId: string, assetId: string) {
  return apiFetch<DepreciationLine[]>(`/fixed-assets/assets/${assetId}/dep-history`, {
    accessToken, tenantId,
  });
}

export function annualScheduleApi(accessToken: string, tenantId: string, months?: number) {
  const q: Record<string, number | undefined> = {};
  if (months) q.months = months;
  return apiFetch<AssetSchedule[]>('/fixed-assets/schedule', { accessToken, tenantId, query: q });
}

// ── Disposals ────────────────────────────────────────────────────

import type {
  Disposal, CreateDisposalInput, DisposalType,
  Maintenance, CreateMaintenanceInput, MaintenanceType,
  AssetRegisterRow, AssetAgingBucket, DisposalSummaryResult,
  AssetStatus as _AssetStatus,
} from '../types';

export function listDisposalsApi(
  accessToken: string,
  tenantId: string,
  query?: { asset_id?: string; type?: DisposalType; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.asset_id) q.asset_id = query.asset_id;
  if (query?.type) q.type = query.type;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<Disposal>>('/fixed-assets/disposals', { accessToken, tenantId, query: q });
}

export function getDisposalApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<Disposal>(`/fixed-assets/disposals/${id}`, { accessToken, tenantId });
}

export function createDisposalApi(accessToken: string, tenantId: string, input: CreateDisposalInput) {
  return apiFetch<Disposal>('/fixed-assets/disposals', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function listAssetDisposalsApi(accessToken: string, tenantId: string, assetId: string) {
  return apiFetch<Disposal[]>(`/fixed-assets/assets/${assetId}/disposals`, { accessToken, tenantId });
}

// ── Maintenance ──────────────────────────────────────────────────

export function listMaintenanceApi(
  accessToken: string,
  tenantId: string,
  query?: { asset_id?: string; type?: MaintenanceType; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.asset_id) q.asset_id = query.asset_id;
  if (query?.type) q.type = query.type;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<Maintenance>>('/fixed-assets/maintenance', { accessToken, tenantId, query: q });
}

export function getMaintenanceApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<Maintenance>(`/fixed-assets/maintenance/${id}`, { accessToken, tenantId });
}

export function createMaintenanceApi(accessToken: string, tenantId: string, input: CreateMaintenanceInput) {
  return apiFetch<Maintenance>('/fixed-assets/maintenance', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function deleteMaintenanceApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/fixed-assets/maintenance/${id}`, {
    accessToken, tenantId, method: 'DELETE',
  });
}

export function listAssetMaintenanceApi(accessToken: string, tenantId: string, assetId: string) {
  return apiFetch<Maintenance[]>(`/fixed-assets/assets/${assetId}/maintenance`, { accessToken, tenantId });
}

// ── Reports ──────────────────────────────────────────────────────

export function reportAssetRegisterApi(
  accessToken: string,
  tenantId: string,
  query?: { category_id?: string; status?: _AssetStatus },
) {
  const q: Record<string, string | undefined> = {};
  if (query?.category_id) q.category_id = query.category_id;
  if (query?.status) q.status = query.status;
  return apiFetch<AssetRegisterRow[]>('/fixed-assets/reports/asset-register', { accessToken, tenantId, query: q });
}

export function reportAssetAgingApi(accessToken: string, tenantId: string) {
  return apiFetch<AssetAgingBucket[]>('/fixed-assets/reports/asset-aging', { accessToken, tenantId });
}

export function reportDisposalSummaryApi(
  accessToken: string,
  tenantId: string,
  query?: { start_date?: string; end_date?: string },
) {
  const q: Record<string, string | undefined> = {};
  if (query?.start_date) q.start_date = query.start_date;
  if (query?.end_date) q.end_date = query.end_date;
  return apiFetch<DisposalSummaryResult>('/fixed-assets/reports/disposal-summary', { accessToken, tenantId, query: q });
}
