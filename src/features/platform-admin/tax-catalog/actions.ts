'use server';

import { adminFetch } from '@/features/platform-admin/api';
import { getAdminToken } from '@/features/platform-admin/actions';
import type { CatalogStatus } from '@/features/tax/moadian/types';

type Result<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

export async function getTaxCatalogStatusAction(): Promise<Result<CatalogStatus>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminFetch<CatalogStatus>('/platform-admin/tax-catalog/status', token) };
  } catch (error) {
    return { status: 'error', message: error instanceof Error ? error.message : 'خطا در ارتباط با سرور' };
  }
}
