'use server';

import { revalidatePath } from 'next/cache';
import { adminFetch } from '@/features/platform-admin/api';
import { getAdminToken } from '@/features/platform-admin/actions';
import type { CatalogInput, CatalogItem, CatalogVersion, StorefrontCatalog } from './types';

type Result<T> = { status: 'success'; data: T } | { status: 'error'; message: string };
const BASE = '/platform-admin/storefront-library';
const PAGE = '/platform-admin/storefront-library';

async function call<T>(path: string, options: Parameters<typeof adminFetch>[2] = {}, refresh = false): Promise<Result<T>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const data = await adminFetch<T>(BASE + path, token, options);
    if (refresh) revalidatePath(PAGE);
    return { status: 'success', data };
  } catch (error) {
    return { status: 'error', message: error instanceof Error ? error.message : 'خطا در ارتباط با سرور' };
  }
}

export async function getStorefrontCatalogAction(): Promise<Result<StorefrontCatalog>> {
  return call('');
}

export async function saveCatalogPackageAction(kind: 'templates' | 'modules', input: CatalogInput): Promise<Result<CatalogItem>> {
  return call(`/${kind}`, { method: 'POST', body: input }, true);
}

export async function publishCatalogPackageAction(kind: 'templates' | 'modules', id: string): Promise<Result<{ published: boolean }>> {
  return call(`/${kind}/${id}/publish`, { method: 'POST' }, true);
}

export async function archiveCatalogPackageAction(kind: 'templates' | 'modules', id: string): Promise<Result<{ archived: boolean }>> {
  return call(`/${kind}/${id}/archive`, { method: 'POST' }, true);
}

export async function discardCatalogDraftAction(kind: 'templates' | 'modules', id: string): Promise<Result<{ discarded: boolean }>> {
  return call(`/${kind}/${id}/draft`, { method: 'DELETE' }, true);
}

export async function listCatalogVersionsAction(kind: 'templates' | 'modules', id: string): Promise<Result<CatalogVersion[]>> {
  return call(`/${kind}/${id}/versions`);
}

export async function restoreCatalogVersionAction(kind: 'templates' | 'modules', id: string, versionId: string): Promise<Result<{ restored: boolean }>> {
  return call(`/${kind}/${id}/versions/${versionId}/restore`, { method: 'POST' }, true);
}
