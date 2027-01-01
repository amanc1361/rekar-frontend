'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import {
  adminLoginApi, adminMeApi, adminDashboardApi, adminListUsersApi,
  adminListSubscriptionsApi, adminListContactsApi, adminUpdateContactStatusApi,
  adminDeleteContactApi, adminChangePasswordApi,
  adminListModulesApi, adminListPlansApi, adminGetPlanApi,
  adminCreatePlanApi, adminUpdatePlanApi, adminDeletePlanApi,
  adminSetUserActiveApi,
  adminTransferTenantOwnershipApi,
  adminListTenantsApi, adminGetTenantDetailApi, adminSetTenantActiveApi,
  adminManualSubscriptionApi, adminCancelSubscriptionApi,
  adminBillingCatalogApi, adminBillingQuoteApi, adminUpdateModulePriceApi, adminUpdatePeriodApi, adminUpdateBillingSettingsApi, adminGrantModulesApi, adminRevokeModuleApi, adminModuleStatsApi,
  adminZarinpalApi, adminSaveZarinpalApi, adminStorefrontDomainRoutingApi, adminSaveStorefrontDomainRoutingApi, type ZarinpalSettings, type StorefrontDomainRoutingSettings,
} from '../api';
import type {
  AdminUser, DashboardStats, AdminUserListItem,
  AdminSubscriptionItem, ContactMessage, ContactStatus, ListResult,
  AdminModule, PlanItem, PlanInput,
  AdminTenantListItem, AdminTenantDetail,
  PurgeDomain, FiscalYearItem, PurgeResult, PurgeInput, BillingCatalog, BillingQuote } from '../types';

const PA_COOKIE = 'pa_token';
const isProd = process.env.NODE_ENV === 'production';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

export async function getAdminToken(): Promise<string | null> {
  const c = await cookies();
  return c.get(PA_COOKIE)?.value ?? null;
}

export async function getStorefrontDomainRoutingAction(): Promise<R<StorefrontDomainRoutingSettings>> {
  const token = await getAdminToken(); if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try { return { status: 'success', data: await adminStorefrontDomainRoutingApi(token) }; }
  catch (e) { return { status: 'error', message: e instanceof Error ? e.message : 'خطا' }; }
}

export async function saveStorefrontDomainRoutingAction(input: StorefrontDomainRoutingSettings): Promise<R<StorefrontDomainRoutingSettings>> {
  const token = await getAdminToken(); if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try { return { status: 'success', data: await adminSaveStorefrontDomainRoutingApi(token, input) }; }
  catch (e) { return { status: 'error', message: e instanceof Error ? e.message : 'خطا' }; }
}

export async function adminLoginAction(
  username: string,
  password: string
): Promise<R<AdminUser>> {
  try {
    const { token, admin } = await adminLoginApi(username, password);
    const c = await cookies();
    c.set(PA_COOKIE, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12, // 12 ساعت
    });
    return { status: 'success', data: admin };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا در ورود' };
  }
}

export async function adminLogoutAction(): Promise<void> {
  const c = await cookies();
  c.delete(PA_COOKIE);
  redirect('/platform-admin/login');
}

export async function getAdminMeAction(): Promise<R<AdminUser>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminMeApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function getAdminDashboardAction(): Promise<R<DashboardStats>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminDashboardApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listAdminUsersAction(q?: string, page = 1): Promise<R<ListResult<AdminUserListItem>>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListUsersApi(token, q, page) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function transferAdminTenantOwnershipAction(tenantId: string, userId: string, expectedOwnerId: string): Promise<R<void>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    await adminTransferTenantOwnershipApi(token, tenantId, userId, expectedOwnerId);
    revalidatePath('/platform-admin/tenants');
    revalidatePath(`/platform-admin/tenants/${tenantId}`);
    revalidatePath('/platform-admin/users');
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا در انتقال مالکیت' };
  }
}

export async function listAdminSubscriptionsAction(status?: string, page = 1): Promise<R<ListResult<AdminSubscriptionItem>>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListSubscriptionsApi(token, status, page) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listAdminContactsAction(status?: string, page = 1): Promise<R<ListResult<ContactMessage>>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListContactsApi(token, status, page) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function updateContactStatusAction(
  id: string, status: ContactStatus, note?: string
): Promise<R<void>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    await adminUpdateContactStatusApi(token, id, status, note);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function deleteContactAction(id: string): Promise<R<void>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    await adminDeleteContactApi(token, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function adminChangePasswordAction(
  oldPassword: string, newPassword: string
): Promise<R<void>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    await adminChangePasswordApi(token, oldPassword, newPassword);
    // بک‌اند پس از تغییر رمز نشست‌های قبلی را باطل می‌کند؛ کوکی همین نشست
    // هم پاک می‌شود تا کاربر به صفحه‌ی ورود برگردد و با رمز جدید وارد شود.
    const c = await cookies();
    c.delete(PA_COOKIE);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── Modules & Plans ──────────────────────────────────────────────

export async function listAdminModulesAction(): Promise<R<AdminModule[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListModulesApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listAdminPlansAction(): Promise<R<PlanItem[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListPlansApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function getAdminPlanAction(id: string): Promise<R<PlanItem>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminGetPlanApi(token, id) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function createAdminPlanAction(input: PlanInput): Promise<R<PlanItem>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminCreatePlanApi(token, input) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function updateAdminPlanAction(id: string, input: PlanInput): Promise<R<PlanItem>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminUpdatePlanApi(token, id, input) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function deleteAdminPlanAction(id: string): Promise<R<{ deleted: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminDeletePlanApi(token, id) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── User activation ──────────────────────────────────────────────

export async function setUserActiveAction(id: string, isActive: boolean): Promise<R<{ is_active: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminSetUserActiveApi(token, id, isActive) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── کنترل نمایش ماژول/زیرمجموعه per-tenant (000059) ──────────────

export async function getTenantEntitlementsAction(
  tenantId: string,
): Promise<R<import('../types').EffectiveModule[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminGetTenantEntitlementsApi } = await import('../api');
    return { status: 'success', data: await adminGetTenantEntitlementsApi(token, tenantId) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function setTenantOverrideAction(
  tenantId: string,
  moduleCode: string,
  isEnabled: boolean,
  featureCode?: string,
): Promise<R<{ ok: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminSetTenantOverrideApi } = await import('../api');
    const data = await adminSetTenantOverrideApi(token, tenantId, {
      module_code: moduleCode,
      feature_code: featureCode,
      is_enabled: isEnabled,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function clearTenantOverrideAction(
  tenantId: string,
  moduleCode: string,
  featureCode?: string,
): Promise<R<{ ok: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminDeleteTenantOverrideApi } = await import('../api');
    const data = await adminDeleteTenantOverrideApi(token, tenantId, moduleCode, featureCode);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listFeaturesAction(): Promise<R<import('../types').ModuleFeature[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminListFeaturesApi } = await import('../api');
    return { status: 'success', data: await adminListFeaturesApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── کنترل سراسری ماژول/زیرمجموعه (برای همه‌ی شرکت‌ها) ──
export async function setModuleActiveAction(code: string, isActive: boolean): Promise<R<{ is_active: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminSetModuleActiveApi } = await import('../api');
    return { status: 'success', data: await adminSetModuleActiveApi(token, code, isActive) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function setFeatureActiveAction(id: string, isActive: boolean): Promise<R<{ is_active: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminSetFeatureActiveApi } = await import('../api');
    return { status: 'success', data: await adminSetFeatureActiveApi(token, id, isActive) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── Tenant management ──
export async function listAdminTenantsAction(search?: string, page = 1, perPage = 20, status = '', sort = 'newest'): Promise<R<ListResult<AdminTenantListItem>>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListTenantsApi(token, search, page, perPage, status, sort) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function getAdminTenantDetailAction(tenantId: string): Promise<R<AdminTenantDetail>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminGetTenantDetailApi(token, tenantId) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function setAdminTenantActiveAction(tenantId: string, isActive: boolean): Promise<R<{ is_active: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminSetTenantActiveApi(token, tenantId, isActive) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function manualSubscriptionAction(tenantId: string, expiresOn: string, moduleCodes?: string[]): Promise<R<{ ok: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminManualSubscriptionApi(token, tenantId, expiresOn, moduleCodes) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function cancelSubscriptionAction(tenantId: string, reason: string, moduleCodes?: string[]): Promise<R<{ ok: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminCancelSubscriptionApi(token, tenantId, reason, moduleCodes) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── حذف دائم داده‌های شرکت ──
export async function listPurgeDomainsAction(): Promise<R<PurgeDomain[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminListPurgeDomainsApi } = await import('../api');
    return { status: 'success', data: await adminListPurgeDomainsApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listTenantFiscalYearsAction(tenantId: string): Promise<R<FiscalYearItem[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminListTenantFiscalYearsApi } = await import('../api');
    return { status: 'success', data: await adminListTenantFiscalYearsApi(token, tenantId) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function purgeTenantDataAction(tenantId: string, input: PurgeInput): Promise<R<PurgeResult>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminPurgeTenantApi } = await import('../api');
    return { status: 'success', data: await adminPurgeTenantApi(token, tenantId, input) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── قیمت‌گذاری ماژولی ────────────────────────────────────────────

export async function billingCatalogAction(): Promise<R<BillingCatalog>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminBillingCatalogApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function billingQuoteAction(
  body: { module_codes: string[]; period_code?: string },
): Promise<R<BillingQuote>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminBillingQuoteApi(token, body) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function updateModulePriceAction(
  code: string,
  body: {
    monthly_price: string;
    discount_percent?: string;
    is_core: boolean;
    is_purchasable: boolean;
  },
): Promise<R<{ updated: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminUpdateModulePriceApi(token, code, body) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function updateBillingPeriodAction(
  code: string,
  body: { name: string; months: number; price_factor: string; sort_order: number },
): Promise<R<{ updated: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminUpdatePeriodApi(token, code, body) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function updateBillingSettingsAction(
  body: { vat_enabled: boolean; vat_rate_percent: string },
): Promise<R<{ updated: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminUpdateBillingSettingsApi(token, body) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function grantModulesAction(
  tenantId: string,
  body: { module_codes: string[]; period_code?: string },
): Promise<R<BillingQuote>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminGrantModulesApi(token, tenantId, body) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function revokeModuleAction(tenantId: string, code: string): Promise<R<{ revoked: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminRevokeModuleApi(token, tenantId, code) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function moduleStatsAction() {
  const token = await getAdminToken();
  if (!token) return { status: 'error' as const, message: 'وارد نشده‌اید' };
  try {
    return { status: 'success' as const, data: await adminModuleStatsApi(token) };
  } catch (e) {
    return { status: 'error' as const, message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── درگاه پرداخت خرید اشتراک (زرین‌پال) ─────────────────────────
export async function getZarinpalSettingsAction(): Promise<R<ZarinpalSettings>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminZarinpalApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function saveZarinpalSettingsAction(input: { provider: 'zarinpal' | 'parsian' | 'zibal'; merchant_id: string; parsian_pin?: string; zibal_merchant?: string; is_sandbox: boolean }): Promise<R<ZarinpalSettings>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminSaveZarinpalApi(token, input) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function moduleSubscriptionsAction(tenantId: string): Promise<R<import('../types').ModuleSubscription[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const { adminModuleSubscriptionsApi } = await import('../api');
    return { status: 'success', data: await adminModuleSubscriptionsApi(token, tenantId) };
  } catch (e) { return { status: 'error', message: e instanceof Error ? e.message : 'خطا' }; }
}
