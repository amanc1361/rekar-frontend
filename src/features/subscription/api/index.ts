import { apiFetch } from '@/lib/api/client';
import type {
  Plan, Subscription, SubscriptionPayment,
  InitiatePaymentResult, VerifyPaymentResult, ZarinpalConfig,
} from '@/types/api';

type AuthArgs = { accessToken: string; tenantId?: string };

// ── Plans ─────────────────────────────────────────────

export async function listPlansApi(args: AuthArgs): Promise<Plan[]> {
  return apiFetch<Plan[]>('/plans', { accessToken: args.accessToken });
}

// ── Subscription (per-tenant) ─────────────────────────

export async function getMySubscriptionApi(args: AuthArgs & { tenantId: string }): Promise<Subscription> {
  return apiFetch<Subscription>('/subscription', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export type EntitlementFeature = { feature_code: string; name: string; enabled: boolean; source: string };
export type EntitlementModule = { code: string; name: string; enabled: boolean; source: string; features: EntitlementFeature[] };

export async function getMyEntitlementsApi(args: AuthArgs & { tenantId: string }): Promise<EntitlementModule[]> {
  return apiFetch<EntitlementModule[]>('/subscription/entitlements', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function cancelSubscriptionApi(args: AuthArgs & { tenantId: string }, reason: string): Promise<void> {
  await apiFetch<void>('/subscription/cancel', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    body: { reason },
  });
}

export async function initiatePaymentApi(
  args: AuthArgs & { tenantId: string },
  input: { plan_id: string; mobile?: string; email?: string }
): Promise<InitiatePaymentResult> {
  return apiFetch<InitiatePaymentResult>('/subscription/payments', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function verifyPaymentApi(
  args: AuthArgs & { tenantId: string },
  paymentId: string, authority: string, status: string
): Promise<VerifyPaymentResult> {
  return apiFetch<VerifyPaymentResult>(`/subscription/payments/${paymentId}/verify`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    query: { Authority: authority, Status: status },
  });
}

export async function getPaymentApi(
  args: AuthArgs & { tenantId: string }, id: string
): Promise<SubscriptionPayment> {
  return apiFetch<SubscriptionPayment>(`/subscription/payments/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listMyPaymentsApi(
  args: AuthArgs & { tenantId: string },
  opts: { page?: number; per_page?: number } = {}
): Promise<{ data: SubscriptionPayment[]; total: number; page: number; per_page: number }> {
  return apiFetch('/subscription/payments', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      page: opts.page ? String(opts.page) : undefined,
      per_page: opts.per_page ? String(opts.per_page) : undefined,
    },
  });
}

// ── Admin ─────────────────────────────────────────────

export async function getZarinpalConfigApi(args: AuthArgs): Promise<ZarinpalConfig> {
  return apiFetch<ZarinpalConfig>('/admin/zarinpal', { accessToken: args.accessToken });
}

export async function saveZarinpalConfigApi(
  args: AuthArgs,
  input: { merchant_id: string; is_sandbox: boolean; callback_url: string }
): Promise<ZarinpalConfig> {
  return apiFetch<ZarinpalConfig>('/admin/zarinpal', {
    method: 'PUT', accessToken: args.accessToken, body: input,
  });
}

// ── خرید ماژولی ──────────────────────────────────────────────────

export type ModuleCatalogItem = {
  code: string; name: string; description: string;
  monthly_price: string;
  /** تخفیف ثابت ماژول (درصد) */
  discount_percent: string;
  is_core: boolean; is_purchasable: boolean; requires: string[];
};

export type QuoteLineItem = {
  module_code: string; module_name: string;
  unit_price: string; line_total: string; module_discount: string;
  is_core: boolean; auto_added: boolean;
  covered: boolean; existing_until?: string; grant_until?: string;
};

export type ModuleQuoteResult = {
  lines: QuoteLineItem[];
  period_code: string; period_name: string; months: number;
  subtotal: string; total: string;
  monthly_equivalent: string; discount_percent: string;
  vat_enabled: boolean; vat_rate_percent: string; vat_amount: string;
};

export type ModuleQuoteBody = {
  module_codes: string[];
  period_code?: string;
};

export const moduleQuoteApi = (args: { accessToken: string; tenantId: string }, body: ModuleQuoteBody) =>
  apiFetch<ModuleQuoteResult>('/subscription/modules/quote', { accessToken: args.accessToken, tenantId: args.tenantId, method: 'POST', body });

export const purchaseModulesApi = (args: { accessToken: string; tenantId: string }, body: ModuleQuoteBody & { mobile?: string; email?: string }) =>
  apiFetch<{ payment_id: string; amount_irr: number; redirect_url: string }>(
    '/subscription/modules/purchase', { accessToken: args.accessToken, tenantId: args.tenantId, method: 'POST', body });

export const verifyModulePurchaseApi = (args: { accessToken: string; tenantId: string }, paymentId: string, authority: string) =>
  apiFetch<{ activated: boolean }>('/subscription/modules/verify', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    method: 'POST', body: { payment_id: paymentId, authority },
  });

export const moduleCatalogApi = (args: { accessToken: string; tenantId: string }) =>
  apiFetch<{ modules: ModuleCatalogItem[]; periods: Array<{ code: string; name: string; months: number; discount_percent: string }>; vat: { enabled: boolean; rate_percent: string } }>(
    '/subscription/modules/catalog', { accessToken: args.accessToken, tenantId: args.tenantId });

export type ModuleStatusResult = {
  active_modules: number;
  expires_at: string | null;
  days_left: number | null;
  subscription_ends_at: string | null;
  subscription_days_left: number | null;
  is_trial: boolean;
  /** ماژول‌های فعال و پایان طرح فعلی هر کدام (تمدید از همین تاریخ) */
  modules: Array<{ code: string; expires_at: string | null; is_trial: boolean }>;
};

export const moduleStatusApi = (args: { accessToken: string; tenantId: string }) =>
  apiFetch<ModuleStatusResult>('/subscription/modules/status', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });

