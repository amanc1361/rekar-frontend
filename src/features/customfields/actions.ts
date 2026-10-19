'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { apiFetch, getErrorMessage } from '@/lib/api';
import type { DocType } from '@/features/printtemplates/types';

export type CustomFieldDef = { id: string; doc_type: DocType; label: string; field_type: 'text' | 'number' | 'date'; sort_order: number; is_active: boolean };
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

export const listFieldDefsAction = async (tenantId: string, docType?: DocType) =>
  run(tenantId, (a) => apiFetch<CustomFieldDef[]>('/custom-fields', { ...a, query: docType ? { doc_type: docType } : undefined }));
export const saveFieldDefAction = async (tenantId: string, id: string | null, body: Omit<CustomFieldDef, 'id'>) =>
  run(tenantId, (a) => apiFetch<{ id: string }>(id ? `/custom-fields/${id}` : '/custom-fields', { ...a, method: id ? 'PUT' : 'POST', body }));
export const deleteFieldDefAction = async (tenantId: string, id: string) => run(tenantId, (a) => apiFetch<void>(`/custom-fields/${id}`, { ...a, method: 'DELETE' }));
export const getFieldValuesAction = async (tenantId: string, docType: DocType, docId: string) =>
  run(tenantId, (a) => apiFetch<Record<string, string>>(`/custom-values/${docType}/${docId}`, a));
export const saveFieldValuesAction = async (tenantId: string, docType: DocType, docId: string, vals: Record<string, string>) =>
  run(tenantId, (a) => apiFetch<void>(`/custom-values/${docType}/${docId}`, { ...a, method: 'PUT', body: vals }));
