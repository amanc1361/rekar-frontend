'use server';

import { adminFetch } from '@/features/platform-admin/api';
import { getAdminToken } from '@/features/platform-admin/actions';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { CrmUser, SegmentCount, TenantSMS } from './types';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function run<T>(fn: (token: string) => Promise<T>): Promise<R<T>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await fn(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

/** فهرست کاربران با پروتکل مشترک ServerDataTable + بخش بازاریابی */
export async function crmUsersAction(p: ListParams, segment: string): Promise<ListPage<CrmUser> | { error: string }> {
  const r = await run((t) => adminFetch<ListPage<CrmUser>>(`/platform-admin/crm/users?${listQueryString({ ...p, extra: { ...(p.extra ?? {}), segment } })}`, t));
  return r.status === 'success' ? r.data : { error: r.message };
}

export async function crmSummaryAction() {
  return run((t) => adminFetch<SegmentCount[]>('/platform-admin/crm/users/summary', t));
}

export async function crmDeleteUserAction(id: string, withCompanies: boolean) {
  return run((t) => adminFetch<{ mode: 'deleted' | 'anonymized'; deleted_companies: string[] }>(
    `/platform-admin/crm/users/${id}`, t, { method: 'DELETE', query: { with_companies: withCompanies ? 'true' : undefined } }));
}

export async function crmDeleteTenantAction(id: string, confirmName: string) {
  return run((t) => adminFetch<{ deleted: boolean }>(`/platform-admin/crm/tenants/${id}`, t, { method: 'DELETE', body: { confirm_name: confirmName } }));
}

export async function crmTenantSmsAction(id: string) {
  return run((t) => adminFetch<TenantSMS>(`/platform-admin/crm/tenants/${id}/sms`, t));
}

export async function crmSetTenantSmsAction(id: string, source: TenantSMS['sms_source']) {
  return run((t) => adminFetch<TenantSMS>(`/platform-admin/crm/tenants/${id}/sms`, t, { method: 'PUT', body: { sms_source: source } }));
}
