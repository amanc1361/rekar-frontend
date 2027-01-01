/**
 * Platform Admin API — fetch خام به backend
 * احراز هویت با token جداگانه (نه کوکی کاربر معمولی)
 */
import type {
  AdminUser, DashboardStats, AdminUserListItem,
  AdminSubscriptionItem, ContactMessage, ContactStatus, ListResult,
  AdminModule, PlanItem, PlanInput,
  AdminTenantListItem, AdminTenantDetail,
  PurgeDomain, FiscalYearItem, PurgeResult, PurgeInput, BillingCatalog, BillingQuote } from '../types';

import { adminLoginRateLimitMessage } from './loginRateLimit';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

type Envelope<T> = { success: boolean; data: T; error?: { code: string; message: string } };

export async function adminFetch<T>(
  path: string,
  token: string,
  options: { method?: string; body?: unknown; query?: Record<string, string | undefined> } = {}
): Promise<T> {
  const { method = 'GET', body, query } = options;
  let url = `${API}${path}`;
  if (query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') qs.set(k, v);
    }
    const s = qs.toString();
    if (s) url += `?${s}`;
  }

  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });

  if (res.status === 204) return undefined as T;

  let payload: Envelope<T>;
  try {
    payload = (await res.json()) as Envelope<T>;
  } catch {
    throw new Error('پاسخ نامعتبر از سرور');
  }
  if (!res.ok || !payload.success) {
    throw new Error(payload?.error?.message ?? 'خطا در ارتباط با سرور');
  }
  return payload.data;
}

// ── Login (no token) ──
export async function adminLoginApi(
  username: string,
  password: string
): Promise<{ token: string; admin: AdminUser }> {
  const res = await fetch(`${API}/platform-admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (res.status === 429) {
    throw new Error(adminLoginRateLimitMessage(res.headers.get('Retry-After')));
  }
  let payload: Envelope<{ token: string; admin: AdminUser }>;
  try {
    payload = await res.json();
  } catch {
    throw new Error('پاسخ نامعتبر از سرور');
  }
  if (!res.ok || !payload.success) {
    throw new Error(payload?.error?.message ?? 'نام کاربری یا رمز عبور نادرست است');
  }
  return payload.data;
}

export const adminMeApi = (token: string) =>
  adminFetch<AdminUser>('/platform-admin/me', token);

export const adminDashboardApi = (token: string) =>
  adminFetch<DashboardStats>('/platform-admin/dashboard', token);

export const adminListUsersApi = (token: string, q?: string, page = 1) =>
  adminFetch<ListResult<AdminUserListItem>>('/platform-admin/users', token, {
    query: { q, page: String(page), per_page: '20' },
  });

export const adminTransferTenantOwnershipApi = (token: string, tenantId: string, userId: string, expectedOwnerId: string) =>
  adminFetch<void>(`/platform-admin/tenants/${tenantId}/transfer-ownership`, token, {
    method: 'POST', body: { user_id: userId, expected_owner_id: expectedOwnerId },
  });

export const adminListSubscriptionsApi = (token: string, status?: string, page = 1) =>
  adminFetch<ListResult<AdminSubscriptionItem>>('/platform-admin/subscriptions', token, {
    query: { status, page: String(page), per_page: '20' },
  });

export const adminListContactsApi = (token: string, status?: string, page = 1) =>
  adminFetch<ListResult<ContactMessage>>('/platform-admin/contacts', token, {
    query: { status, page: String(page), per_page: '20' },
  });

export const adminUpdateContactStatusApi = (
  token: string, id: string, status: ContactStatus, note?: string
) =>
  adminFetch<void>(`/platform-admin/contacts/${id}/status`, token, {
    method: 'PUT',
    body: { status, note: note ?? '' },
  });

export const adminDeleteContactApi = (token: string, id: string) =>
  adminFetch<void>(`/platform-admin/contacts/${id}`, token, { method: 'DELETE' });

export const adminChangePasswordApi = (
  token: string, oldPassword: string, newPassword: string
) =>
  adminFetch<void>('/platform-admin/password', token, {
    method: 'PUT',
    body: { old_password: oldPassword, new_password: newPassword },
  });

// ── Modules & Plans ──────────────────────────────────────────────

export const adminListModulesApi = (token: string) =>
  adminFetch<AdminModule[]>('/platform-admin/modules', token);

export const adminListPlansApi = (token: string) =>
  adminFetch<PlanItem[]>('/platform-admin/plans', token);

export const adminGetPlanApi = (token: string, id: string) =>
  adminFetch<PlanItem>(`/platform-admin/plans/${id}`, token);

export const adminCreatePlanApi = (token: string, input: PlanInput) =>
  adminFetch<PlanItem>('/platform-admin/plans', token, { method: 'POST', body: input });

export const adminUpdatePlanApi = (token: string, id: string, input: PlanInput) =>
  adminFetch<PlanItem>(`/platform-admin/plans/${id}`, token, { method: 'PUT', body: input });

export const adminDeletePlanApi = (token: string, id: string) =>
  adminFetch<{ deleted: boolean }>(`/platform-admin/plans/${id}`, token, { method: 'DELETE' });

// ── User activation ──────────────────────────────────────────────

export const adminSetUserActiveApi = (token: string, id: string, isActive: boolean) =>
  adminFetch<{ is_active: boolean }>(`/platform-admin/users/${id}/active`, token, {
    method: 'PUT',
    body: { is_active: isActive },
  });

// ── کنترل نمایش ماژول/زیرمجموعه per-tenant (000059) ──────────────

export const adminListFeaturesApi = (token: string) =>
  adminFetch<import('../types').ModuleFeature[]>('/platform-admin/features', token);

export const adminGetTenantEntitlementsApi = (token: string, tenantId: string) =>
  adminFetch<import('../types').EffectiveModule[]>(
    `/platform-admin/tenants/${tenantId}/entitlements`, token);

export const adminSetTenantOverrideApi = (
  token: string,
  tenantId: string,
  body: { module_code: string; feature_code?: string; is_enabled: boolean; note?: string },
) =>
  adminFetch<{ ok: boolean }>(`/platform-admin/tenants/${tenantId}/overrides`, token, {
    method: 'PUT', body,
  });

// ── کنترل سراسری ماژول/زیرمجموعه (برای همه‌ی شرکت‌ها) ────────────

export const adminSetModuleActiveApi = (token: string, code: string, isActive: boolean) =>
  adminFetch<{ ok: boolean; is_active: boolean }>(
    `/platform-admin/modules/${code}/active`, token, {
      method: 'PUT', body: { is_active: isActive },
    });

export const adminSetFeatureActiveApi = (token: string, id: string, isActive: boolean) =>
  adminFetch<{ ok: boolean; is_active: boolean }>(
    `/platform-admin/features/${id}/active`, token, {
      method: 'PUT', body: { is_active: isActive },
    });

export const adminDeleteTenantOverrideApi = (
  token: string,
  tenantId: string,
  moduleCode: string,
  featureCode?: string,
) =>
  adminFetch<{ ok: boolean }>(`/platform-admin/tenants/${tenantId}/overrides`, token, {
    method: 'DELETE',
    query: { module_code: moduleCode, feature_code: featureCode },
  });

// ── Tenant management ──
export const adminListTenantsApi = (token: string, search?: string, page = 1, perPage = 20, status = '', sort = 'newest') =>
  adminFetch<ListResult<AdminTenantListItem>>('/platform-admin/tenants', token, {
    query: { search, page: String(page), per_page: String(perPage), status, sort },
  });

export const adminGetTenantDetailApi = (token: string, tenantId: string) =>
  adminFetch<AdminTenantDetail>(`/platform-admin/tenants/${tenantId}/detail`, token);

export const adminSetTenantActiveApi = (token: string, tenantId: string, isActive: boolean) =>
  adminFetch<{ is_active: boolean }>(`/platform-admin/tenants/${tenantId}/active`, token, {
    method: 'PUT',
    body: { is_active: isActive },
  });

// ── Manual subscription management ──
export const adminManualSubscriptionApi = (token: string, tenantId: string, expiresOn: string, moduleCodes?: string[]) =>
  adminFetch<{ ok: boolean }>(`/platform-admin/tenants/${tenantId}/subscription`, token, {
    method: 'POST',
    body: { expires_on: expiresOn, module_codes: moduleCodes },
  });

export const adminCancelSubscriptionApi = (token: string, tenantId: string, reason: string, moduleCodes?: string[]) =>
  adminFetch<{ ok: boolean }>(`/platform-admin/tenants/${tenantId}/subscription/cancel`, token, {
    method: 'POST',
    body: { reason, module_codes: moduleCodes },
  });

// ── حذف دائم داده‌های شرکت ──
export const adminListPurgeDomainsApi = (token: string) =>
  adminFetch<{ domains: PurgeDomain[] }>('/platform-admin/purge/domains', token)
    .then((d) => d.domains);

export const adminListTenantFiscalYearsApi = (token: string, tenantId: string) =>
  adminFetch<{ fiscal_years: FiscalYearItem[] }>(
    `/platform-admin/tenants/${tenantId}/fiscal-years`, token)
    .then((d) => d.fiscal_years);

export const adminPurgeTenantApi = (token: string, tenantId: string, input: PurgeInput) =>
  adminFetch<PurgeResult>(`/platform-admin/tenants/${tenantId}/purge`, token, {
    method: 'POST',
    body: input,
  });

// ── قیمت‌گذاری ماژولی ────────────────────────────────────────────

export const adminBillingCatalogApi = (token: string) =>
  adminFetch<BillingCatalog>('/platform-admin/billing/catalog', token);

export const adminBillingQuoteApi = (
  token: string,
  body: { module_codes: string[]; period_code?: string },
) => adminFetch<BillingQuote>('/platform-admin/billing/quote', token, { method: 'POST', body });

export const adminUpdateModulePriceApi = (
  token: string,
  code: string,
  body: {
    monthly_price: string;
    discount_percent?: string;
    is_core: boolean;
    is_purchasable: boolean;
  },
) => adminFetch<{ updated: boolean }>(`/platform-admin/billing/modules/${code}`, token, { method: 'PUT', body });

export const adminUpdatePeriodApi = (
  token: string,
  code: string,
  body: { name: string; months: number; price_factor: string; sort_order: number },
) => adminFetch<{ updated: boolean }>(`/platform-admin/billing/periods/${code}`, token, { method: 'PUT', body });

export const adminUpdateBillingSettingsApi = (
  token: string,
  body: { vat_enabled: boolean; vat_rate_percent: string },
) => adminFetch<{ updated: boolean }>('/platform-admin/billing/settings', token, { method: 'PUT', body });

export const adminGrantModulesApi = (
  token: string,
  tenantId: string,
  body: { module_codes: string[]; period_code?: string },
) => adminFetch<BillingQuote>(`/platform-admin/tenants/${tenantId}/billing/grant`, token, { method: 'POST', body });

export const adminRevokeModuleApi = (token: string, tenantId: string, code: string) =>
  adminFetch<{ revoked: boolean }>(`/platform-admin/tenants/${tenantId}/billing/${code}`, token, { method: 'DELETE' });

export type ModuleStatsData = {
  mrr: number;
  paying_tenants: number;
  trial_tenants: number;
  expiring_soon: number;
  top_modules: Array<{ code: string; name: string; tenant_count: number }>;
};

export const adminModuleStatsApi = (token: string) =>
  adminFetch<ModuleStatsData>('/platform-admin/billing/stats', token);

// ── درگاه پرداخت خرید اشتراک (زرین‌پال) ─────────────────────────
export type ZarinpalSettings = { provider: 'zarinpal' | 'parsian' | 'zibal'; merchant_id: string; has_parsian_pin: boolean; has_zibal_merchant: boolean; is_sandbox: boolean; callback_url: string; updated_at: string };
export const adminZarinpalApi = (token: string) => adminFetch<ZarinpalSettings>('/platform-admin/zarinpal', token);
export const adminSaveZarinpalApi = (token: string, input: { provider: 'zarinpal' | 'parsian' | 'zibal'; merchant_id: string; parsian_pin?: string; zibal_merchant?: string; is_sandbox: boolean }) =>
  adminFetch<ZarinpalSettings>('/platform-admin/zarinpal', token, { method: 'PUT', body: input });

export type StorefrontDomainRoutingSettings = { platform_hosts: string[]; storefront_base_domain: string; cname_target: string };
export const adminStorefrontDomainRoutingApi = (token: string) => adminFetch<StorefrontDomainRoutingSettings>('/platform-admin/storefront-domain-settings', token);
export const adminSaveStorefrontDomainRoutingApi = (token: string, input: StorefrontDomainRoutingSettings) =>
  adminFetch<StorefrontDomainRoutingSettings>('/platform-admin/storefront-domain-settings', token, { method: 'PUT', body: input });

export const adminModuleSubscriptionsApi = (token: string, tenantId: string) =>
  adminFetch<import('../types').ModuleSubscription[]>(`/platform-admin/tenants/${tenantId}/subscription`, token);
