'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import * as api from '../api';
import type { AssetOp } from '../api';
import type { CategoryInput, AssetInput } from '../types';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function run<T>(tenantId: string, fn: (a: { accessToken: string; tenantId: string }) => Promise<T>): Promise<R<T>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await fn({ accessToken, tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export const listCategoriesAction = async (t: string) => run(t, api.listCategoriesApi);
export const saveCategoryAction = async (t: string, id: string | null, body: CategoryInput) =>
  run(t, (a) => (id ? api.updateCategoryApi(a, id, body) : api.createCategoryApi(a, body)));
export const deleteCategoryAction = async (t: string, id: string) => run(t, (a) => api.deleteCategoryApi(a, id));
export const seedCategoriesAction = async (t: string) => run(t, api.seedCategoriesApi);

export const listLocationsAction = async (t: string) => run(t, api.listLocationsApi);
export const saveLocationAction = async (t: string, id: string | null, body: object) => run(t, (a) => api.saveLocationApi(a, id, body));
export const deleteLocationAction = async (t: string, id: string) => run(t, (a) => api.deleteLocationApi(a, id));
export const listCustodiansAction = async (t: string) => run(t, api.listCustodiansApi);
export const saveCustodianAction = async (t: string, id: string | null, body: object) => run(t, (a) => api.saveCustodianApi(a, id, body));
export const deleteCustodianAction = async (t: string, id: string) => run(t, (a) => api.deleteCustodianApi(a, id));
export const searchDetailsAction = async (t: string, kind: 'person' | 'cost_center', q: string) => run(t, (a) => api.searchDetailsApi(a, kind, q));

export const listAssetsAction = async (t: string, query: Record<string, string>) => run(t, (a) => api.listAssetsApi(a, query));
export const getAssetAction = async (t: string, id: string) => run(t, (a) => api.getAssetApi(a, id));
export const assetHistoryAction = async (t: string, id: string) => run(t, (a) => api.assetHistoryApi(a, id));
export const createAssetAction = async (t: string, body: AssetInput) => run(t, (a) => api.createAssetApi(a, body));
export const updateAssetAction = async (t: string, id: string, body: AssetInput) => run(t, (a) => api.updateAssetApi(a, id, body));
export const deleteAssetAction = async (t: string, id: string) => run(t, (a) => api.deleteAssetApi(a, id));
export const assetOpAction = async (t: string, id: string, op: AssetOp, body: object) => run(t, (a) => api.assetOpApi(a, id, op, body));

export const listAttachmentsAction = async (t: string, id: string) => run(t, (a) => api.listAttachmentsApi(a, id));
export const uploadAttachmentAction = async (t: string, id: string, form: FormData) => run(t, (a) => api.uploadAttachmentApi(a, id, form));
export const deleteAttachmentAction = async (t: string, id: string, att: string) => run(t, (a) => api.deleteAttachmentApi(a, id, att));

export const listRunsAction = async (t: string) => run(t, api.listRunsApi);
export const getRunAction = async (t: string, id: string) => run(t, (a) => api.getRunApi(a, id));
export const previewDepreciationAction = async (t: string, body: object) => run(t, (a) => api.previewDepreciationApi(a, body));
export const postDepreciationAction = async (t: string, body: object) => run(t, (a) => api.postDepreciationApi(a, body));
export const cancelRunAction = async (t: string, id: string) => run(t, (a) => api.cancelRunApi(a, id));

export const listCountsAction = async (t: string) => run(t, api.listCountsApi);
export const getCountAction = async (t: string, id: string) => run(t, (a) => api.getCountApi(a, id));
export const createCountAction = async (t: string, body: object) => run(t, (a) => api.createCountApi(a, body));
export const updateCountLineAction = async (t: string, id: string, line: string, body: object) => run(t, (a) => api.updateCountLineApi(a, id, line, body));
export const closeCountAction = async (t: string, id: string) => run(t, (a) => api.closeCountApi(a, id));

export const reportCatalogAction = async (t: string) => run(t, api.reportCatalogApi);
export const runReportAction = async (t: string, name: string, query: Record<string, string>) => run(t, (a) => api.runReportApi(a, name, query));
