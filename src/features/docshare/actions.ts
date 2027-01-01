'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { apiFetch, getErrorMessage } from '@/lib/api';
import type { DocType } from '@/features/printtemplates/types';

export type DocShare = {
  id: string;
  token: string;
  created_at: string;
  view_count: number;
  last_viewed_at: string | null;
  /**
   * فاز ۲ — اختیاری تا قرارداد بک‌اند برسد: زمان انقضای لینک (RFC3339).
   * نبودش یعنی سرور انقضا اعلام نکرده و UI همین را صریح می‌گوید.
   */
  expires_at?: string | null;
  /** اختیاری: لینک منقضی شده ولی رکوردش هنوز برگشته است */
  expired?: boolean;
};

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

export const getShareAction = async (tenantId: string, docType: DocType, docId: string) =>
  run(tenantId, (a) => apiFetch<DocShare | null>('/document-shares', { ...a, query: { doc_type: docType, doc_id: docId } }));
export const createShareAction = async (tenantId: string, docType: DocType, docId: string) =>
  run(tenantId, (a) => apiFetch<DocShare>('/document-shares', { ...a, method: 'POST', body: { doc_type: docType, doc_id: docId } }));
export const revokeShareAction = async (tenantId: string, id: string) =>
  run(tenantId, (a) => apiFetch<void>(`/document-shares/${id}`, { ...a, method: 'DELETE' }));

export type PublicShare = {
  doc_type: DocType; doc: unknown; party: Record<string, unknown>; company: Record<string, string | null>;
  template: unknown; custom: { k: string; v: string; type: string }[];
  /** اختیاری از بک‌اند: انقضای همین لینک (RFC3339) */
  expires_at?: string | null;
};
/** صفحه‌ی عمومی (بدون ورود) */
export async function getPublicShareAction(token: string, countView = true): Promise<R<PublicShare>> {
  try {
    return { status: 'success', data: await apiFetch<PublicShare>(`/public/document-shares/${encodeURIComponent(token)}`, countView ? {} : { query: { view: '0' } }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** نشانی دانلود PDF سمت سرور لینک اشتراک */
export async function sharePdfUrl(token: string): Promise<string> {
  return `${(process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '')}/public/document-shares/${encodeURIComponent(token)}/pdf`;
}
