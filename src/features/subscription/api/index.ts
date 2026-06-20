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
