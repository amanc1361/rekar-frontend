'use server';

import { revalidatePath } from 'next/cache';
import { TERMS_VERSION } from '@/constants/terms';
import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import {
  listPlansApi, getMySubscriptionApi, cancelSubscriptionApi,
  initiatePaymentApi, verifyPaymentApi, getPaymentApi, listMyPaymentsApi,
  getZarinpalConfigApi, saveZarinpalConfigApi,
  getMyEntitlementsApi, type EntitlementModule,
  moduleQuoteApi, purchaseModulesApi, verifyModulePurchaseApi, moduleCatalogApi, moduleStatusApi } from '../api';
import type { ModuleQuoteBody, ModuleQuoteResult } from '../api';
import type {
  Plan, Subscription, SubscriptionPayment, InitiatePaymentResult,
  VerifyPaymentResult, ZarinpalConfig,
} from '@/types/api';

export type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

async function withAuth<T>(
  fn: (token: string) => Promise<T>
): Promise<ActionResult<T>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await fn(accessToken);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listPlansAction(): Promise<ActionResult<Plan[]>> {
  return withAuth((token) => listPlansApi({ accessToken: token }));
}

export async function getMySubscriptionAction(tenantId: string): Promise<ActionResult<Subscription>> {
  return withAuth((token) => getMySubscriptionApi({ accessToken: token, tenantId }));
}

export async function getMyEntitlementsAction(tenantId: string): Promise<ActionResult<EntitlementModule[]>> {
  return withAuth((token) => getMyEntitlementsApi({ accessToken: token, tenantId }));
}

export async function cancelSubscriptionAction(
  tenantId: string, reason: string
): Promise<ActionResult<void>> {
  const r = await withAuth((token) => cancelSubscriptionApi({ accessToken: token, tenantId }, reason));
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/subscription`);
  return r;
}

export async function initiatePaymentAction(
  tenantId: string,
  input: { plan_id: string; mobile?: string; email?: string }, acceptedTermsVersion: string,
): Promise<ActionResult<InitiatePaymentResult>> {
  if (acceptedTermsVersion !== TERMS_VERSION) return { status: 'error', message: 'برای ادامه، قرارداد خرید را مطالعه و تأیید کنید.' };
  return withAuth((token) => initiatePaymentApi({ accessToken: token, tenantId }, input));
}

export async function verifyPaymentAction(
  tenantId: string,
  paymentId: string, authority: string, status: string
): Promise<ActionResult<VerifyPaymentResult>> {
  const r = await withAuth((token) =>
    verifyPaymentApi({ accessToken: token, tenantId }, paymentId, authority, status)
  );
  if (r.status === 'success') {
    revalidatePath(`/tenants/${tenantId}/subscription`);
    revalidatePath(`/tenants/${tenantId}`);
  }
  return r;
}

export async function getPaymentAction(
  tenantId: string, id: string
): Promise<ActionResult<SubscriptionPayment>> {
  return withAuth((token) => getPaymentApi({ accessToken: token, tenantId }, id));
}

export async function listMyPaymentsAction(
  tenantId: string,
  opts: { page?: number; per_page?: number } = {}
): Promise<ActionResult<{ data: SubscriptionPayment[]; total: number; page: number; per_page: number }>> {
  return withAuth((token) => listMyPaymentsApi({ accessToken: token, tenantId }, opts));
}

// Admin
export async function getZarinpalConfigAction(): Promise<ActionResult<ZarinpalConfig>> {
  return withAuth((token) => getZarinpalConfigApi({ accessToken: token }));
}

export async function saveZarinpalConfigAction(
  input: { merchant_id: string; is_sandbox: boolean; callback_url: string }
): Promise<ActionResult<ZarinpalConfig>> {
  return withAuth((token) => saveZarinpalConfigApi({ accessToken: token }, input));
}

// ── خرید ماژولی ──────────────────────────────────────────────────

export async function moduleQuoteAction(
  tenantId: string, body: ModuleQuoteBody,
): Promise<ActionResult<ModuleQuoteResult>> {
  return withAuth((token) => moduleQuoteApi({ accessToken: token, tenantId }, body));
}

export async function purchaseModulesAction(
  tenantId: string, body: ModuleQuoteBody & { mobile?: string; email?: string }, acceptedTermsVersion: string,
): Promise<ActionResult<{ payment_id: string; amount_irr: number; redirect_url: string }>> {
  if (acceptedTermsVersion !== TERMS_VERSION) return { status: 'error', message: 'برای ادامه، قرارداد خرید را مطالعه و تأیید کنید.' };
  return withAuth((token) => purchaseModulesApi({ accessToken: token, tenantId }, body));
}

export async function verifyModulePurchaseAction(
  tenantId: string, paymentId: string, authority: string,
): Promise<ActionResult<{ activated: boolean }>> {
  return withAuth((token) => verifyModulePurchaseApi({ accessToken: token, tenantId }, paymentId, authority));
}

export async function moduleCatalogAction(tenantId: string) {
  return withAuth((token) => moduleCatalogApi({ accessToken: token, tenantId }));
}

export async function moduleStatusAction(tenantId: string) {
  return withAuth((token) => moduleStatusApi({ accessToken: token, tenantId }));
}

