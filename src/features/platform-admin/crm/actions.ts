'use server';

import { adminFetch } from '@/features/platform-admin/api';
import { getAdminToken } from '@/features/platform-admin/actions';
import type { CrmFilter, CrmUser, TenantSMS } from './types';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };
const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

async function run<T>(fn: (token: string) => Promise<T>): Promise<R<T>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await fn(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

const query = (f: CrmFilter): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries({ ...f, page: f.page ? String(f.page) : undefined, per_page: '50' }).map(([k, v]) => [k, v === undefined ? undefined : String(v)]));

export async function crmUsersAction(f: CrmFilter) {
  return run((t) => adminFetch<{ data: CrmUser[]; total: number }>('/platform-admin/crm/users', t, { query: query(f) }));
}

/** خروجی CSV با همان فیلترها (متن برای ساخت فایل در مرورگر) */
export async function crmExportAction(f: CrmFilter): Promise<R<string>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== '' && k !== 'page') qs.set(k, String(v));
  const res = await fetch(`${API}/platform-admin/crm/users/export?${qs}`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!res.ok) return { status: 'error', message: `خروجی ناموفق بود (کد ${res.status})` };
  return { status: 'success', data: await res.text() };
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
