import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import type {
  Category, CategoryInput, Location, Custodian, DetailOption, Asset, AssetInput, AssetHistory, Attachment,
  DepreciationPreview, DepreciationRun, DepreciationLine, Count, Report, ReportInfo,
} from '../types';

type A = { accessToken: string; tenantId: string };
const o = (a: A) => ({ accessToken: a.accessToken, tenantId: a.tenantId });

export const listCategoriesApi = (a: A) => apiFetch<Category[]>('/fixed-assets/categories', o(a));
export const createCategoryApi = (a: A, body: CategoryInput) => apiFetch<Category>('/fixed-assets/categories', { ...o(a), method: 'POST', body });
export const updateCategoryApi = (a: A, id: string, body: CategoryInput) => apiFetch<Category>(`/fixed-assets/categories/${id}`, { ...o(a), method: 'PUT', body });
export const deleteCategoryApi = (a: A, id: string) => apiFetch<void>(`/fixed-assets/categories/${id}`, { ...o(a), method: 'DELETE' });
export const seedCategoriesApi = (a: A) => apiFetch<{ created: number }>('/fixed-assets/categories/defaults', { ...o(a), method: 'POST' });

export const listLocationsApi = (a: A) => apiFetch<Location[]>('/fixed-assets/locations', o(a));
export const saveLocationApi = (a: A, id: string | null, body: object) =>
  apiFetch<{ id: string }>(id ? `/fixed-assets/locations/${id}` : '/fixed-assets/locations', { ...o(a), method: id ? 'PUT' : 'POST', body });
export const deleteLocationApi = (a: A, id: string) => apiFetch<void>(`/fixed-assets/locations/${id}`, { ...o(a), method: 'DELETE' });
export const listCustodiansApi = (a: A) => apiFetch<Custodian[]>('/fixed-assets/custodians', o(a));
export const saveCustodianApi = (a: A, id: string | null, body: object) =>
  apiFetch<{ id: string }>(id ? `/fixed-assets/custodians/${id}` : '/fixed-assets/custodians', { ...o(a), method: id ? 'PUT' : 'POST', body });
export const deleteCustodianApi = (a: A, id: string) => apiFetch<void>(`/fixed-assets/custodians/${id}`, { ...o(a), method: 'DELETE' });
export const searchDetailsApi = (a: A, kind: 'person' | 'cost_center', q: string) =>
  apiFetch<DetailOption[]>('/fixed-assets/details', { ...o(a), query: { kind, q } });

export const listAssetsApi = (a: A, query: Record<string, string>) => apiFetchWithMeta<Asset[]>('/fixed-assets/assets', { ...o(a), query });
export const getAssetApi = (a: A, id: string) => apiFetch<Asset>(`/fixed-assets/assets/${id}`, o(a));
export const assetHistoryApi = (a: A, id: string) => apiFetch<AssetHistory>(`/fixed-assets/assets/${id}/history`, o(a));
export const createAssetApi = (a: A, body: AssetInput) => apiFetch<Asset>('/fixed-assets/assets', { ...o(a), method: 'POST', body });
export const updateAssetApi = (a: A, id: string, body: AssetInput) => apiFetch<Asset>(`/fixed-assets/assets/${id}`, { ...o(a), method: 'PUT', body });
export const deleteAssetApi = (a: A, id: string) => apiFetch<void>(`/fixed-assets/assets/${id}`, { ...o(a), method: 'DELETE' });
export type AssetOp = 'acquire' | 'opening' | 'add-cost' | 'capitalize' | 'transfer' | 'revalue' | 'impair' | 'sell' | 'dispose';
export const assetOpApi = (a: A, id: string, op: AssetOp, body: object) => apiFetch<Asset>(`/fixed-assets/assets/${id}/${op}`, { ...o(a), method: 'POST', body });

export const listAttachmentsApi = (a: A, id: string) => apiFetch<Attachment[]>(`/fixed-assets/assets/${id}/attachments`, o(a));
export const deleteAttachmentApi = (a: A, id: string, att: string) => apiFetch<void>(`/fixed-assets/assets/${id}/attachments/${att}`, { ...o(a), method: 'DELETE' });
export async function uploadAttachmentApi(a: A, id: string, form: FormData): Promise<Attachment> {
  const API_URL = process.env.NEXT_PUBLIC_API_LOCAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '/api/v1';
  const res = await fetch(`${API_URL}/fixed-assets/assets/${id}/attachments`, {
    method: 'POST', headers: { Authorization: `Bearer ${a.accessToken}`, 'X-Tenant-ID': a.tenantId }, body: form,
  });
  let payload: { success: boolean; data?: Attachment; error?: { message: string } };
  try { payload = await res.json(); } catch { throw new Error('پاسخ نامعتبر از سرور'); }
  if (!payload.success) throw new Error(payload.error?.message ?? 'خطا در بارگذاری فایل');
  return payload.data as Attachment;
}

export const listRunsApi = (a: A) => apiFetch<DepreciationRun[]>('/fixed-assets/depreciation/runs', o(a));
export const getRunApi = (a: A, id: string) => apiFetch<{ run: DepreciationRun; lines: DepreciationLine[] }>(`/fixed-assets/depreciation/runs/${id}`, o(a));
export const previewDepreciationApi = (a: A, body: object) => apiFetch<DepreciationPreview>('/fixed-assets/depreciation/preview', { ...o(a), method: 'POST', body });
export const postDepreciationApi = (a: A, body: object) => apiFetch<DepreciationRun>('/fixed-assets/depreciation/runs', { ...o(a), method: 'POST', body });
export const cancelRunApi = (a: A, id: string) => apiFetch<void>(`/fixed-assets/depreciation/runs/${id}/cancel`, { ...o(a), method: 'POST' });

export const listCountsApi = (a: A) => apiFetch<Count[]>('/fixed-assets/counts', o(a));
export const getCountApi = (a: A, id: string) => apiFetch<Count>(`/fixed-assets/counts/${id}`, o(a));
export const createCountApi = (a: A, body: object) => apiFetch<Count>('/fixed-assets/counts', { ...o(a), method: 'POST', body });
export const updateCountLineApi = (a: A, id: string, line: string, body: object) =>
  apiFetch<void>(`/fixed-assets/counts/${id}/lines/${line}`, { ...o(a), method: 'PUT', body });
export const closeCountApi = (a: A, id: string) => apiFetch<void>(`/fixed-assets/counts/${id}/close`, { ...o(a), method: 'POST' });

export const reportCatalogApi = (a: A) => apiFetch<ReportInfo[]>('/fixed-assets/reports', o(a));
export const runReportApi = (a: A, name: string, query: Record<string, string>) => apiFetchWithMeta<Report>(`/fixed-assets/reports/${name}`, { ...o(a), query });
