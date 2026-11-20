'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createTenantApi, inviteMemberApi, updateTenantApi, updateSettingsApi, uploadLogoApi,
  createMemberApi, revokeInvitationApi,
  type TenantListItem,
} from '../api';
import { createTenantSchema } from '../validation';
import type {
  Tenant, TenantMember, TenantWithDetails,
  TenantInvitation, SeatUsage, CreateMemberInput,
} from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';


function zodErrorToFormState(error: import('zod').ZodError): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (path && !fieldErrors[path]) fieldErrors[path] = issue.message;
  }
  return { ok: false, message: 'لطفاً موارد قرمز را اصلاح کنید', fieldErrors };
}

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

// ── Create tenant ─────────────────────────────────────────────────

export async function createTenantAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = createTenantSchema.safeParse({
    name: formData.get('name'),
    legal_name: formData.get('legal_name'),
    national_id: formData.get('national_id'),
    tax_id: formData.get('tax_id'),
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { ok: false, message: 'لطفاً مجدداً وارد شوید' };
  }

  let tenantId: string;
  try {
    const result = await createTenantApi(accessToken, {
      name: parsed.data.name,
      legal_name: parsed.data.legal_name,
      national_id: parsed.data.national_id,
      tax_id: parsed.data.tax_id,
      base_currency_code: 'IRR',
      fiscal_year_start: 1,
      date_format: 'jalali',
      language: 'fa',
      timezone: 'Asia/Tehran',
    });
    tenantId = result.tenant.id;
  } catch (e) {
    return errorToFormState(e);
  }

  redirect(`/tenants/${tenantId}`);
}

// ── List my tenants — Server Component با apiAuthed ───────────────

export async function listMyTenantsAction(): Promise<ActionResult<TenantListItem[]>> {
  try {
    const data = await apiAuthed<TenantListItem[]>('/tenants');
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Get tenant detail ─────────────────────────────────────────────

export async function getTenantAction(tenantId: string): Promise<ActionResult<TenantWithDetails>> {
  try {
    const data = await apiAuthed<TenantWithDetails>(`/tenants/${tenantId}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── List members ──────────────────────────────────────────────────

export async function listMembersAction(tenantId: string): Promise<ActionResult<TenantMember[]>> {
  try {
    const members = new Map<string, TenantMember>();
    const limit = 100;
    for (let page = 1; ; page++) {
      const batch = await apiAuthed<TenantMember[]>(`/tenants/${tenantId}/members?page=${page}&limit=${limit}`, { tenantId });
      for (const member of batch) members.set(member.id, member);
      if (batch.length < limit) break;
    }
    return { status: 'success', data: [...members.values()] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function inviteMemberAction(
  tenantId: string,
  input: { phone?: string; email?: string; full_name?: string; channel?: 'sms' | 'email'; role_ids: string[] }
): Promise<ActionResult<import('../api').SmartInviteResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await inviteMemberApi(accessToken, tenantId, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Create member directly (owner, with password) ─────────────────

export async function createMemberAction(
  tenantId: string,
  input: CreateMemberInput
): Promise<ActionResult<TenantMember>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createMemberApi(accessToken, tenantId, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Seat usage (subscription user limit) ──────────────────────────

export async function getSeatsAction(tenantId: string): Promise<ActionResult<SeatUsage>> {
  try {
    const data = await apiAuthed<SeatUsage>(`/tenants/${tenantId}/members/seats`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── List invitations ──────────────────────────────────────────────

export async function listInvitationsAction(
  tenantId: string
): Promise<ActionResult<TenantInvitation[]>> {
  try {
    const data = await apiAuthed<TenantInvitation[]>(`/tenants/${tenantId}/invitations`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Revoke invitation ─────────────────────────────────────────────

export async function revokeInvitationAction(
  tenantId: string,
  invitationId: string
): Promise<ActionResult<null>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await revokeInvitationApi(accessToken, tenantId, invitationId);
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Update tenant info ────────────────────────────────────────────

export async function updateTenantInfoAction(
  tenantId: string,
  input: {
    name?: string;
    legal_name?: string;
    national_id?: string;
    tax_id?: string;
  }
): Promise<ActionResult<Tenant>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateTenantApi(accessToken, tenantId, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Update tenant settings ────────────────────────────────────────

export async function updateTenantSettingsAction(
  tenantId: string,
  input: {
    base_currency_code?: string;
    fiscal_year_start?: number;
    date_format?: 'jalali' | 'gregorian';
    language?: 'fa' | 'en';
    timezone?: string;
    decimal_places?: number;
  }
): Promise<ActionResult<unknown>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateSettingsApi(accessToken, tenantId, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Upload logo ───────────────────────────────────────────────────
// نکته: server action تنها FormData می‌تواند بگیرد
export async function uploadLogoAction(
  tenantId: string,
  formData: FormData
): Promise<ActionResult<Tenant>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };

  const file = formData.get('logo') as File | null;
  if (!file || !(file instanceof File) || file.size === 0) {
    return { status: 'error', message: 'فایل لوگو الزامی است' };
  }

  try {
    const data = await uploadLogoApi(accessToken, tenantId, file);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/**
 * راه‌اندازی خودکار: seed کدینگ + انبار پیش‌فرض + اتصال همه‌ی حساب‌های تنظیمات.
 * idempotent — چند بار صدا زدن ایمن است.
 */
export type OnboardingResult = {
  chart_seeded: boolean;
  warehouse_created: boolean;
  linked_accounts: number;
  ui_mode: 'simple' | 'full';
};

export async function runOnboardingAction(
  tenantId: string,
  businessType: 'retail' | 'service' | 'company' | 'manufacturing',
  uiMode?: 'simple' | 'full',
): Promise<ActionResult<OnboardingResult>> {
  try {
    const data = await apiAuthed<OnboardingResult>(`/tenants/${tenantId}/onboarding`, {
      tenantId, method: 'POST', body: { business_type: businessType, ui_mode: uiMode },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** سوییچ نمای ساده/کامل */
export async function setUIModeAction(
  tenantId: string,
  uiMode: 'simple' | 'full',
): Promise<ActionResult<{ ui_mode: string }>> {
  try {
    const data = await apiAuthed<{ ui_mode: string }>(`/tenants/${tenantId}/ui-mode`, {
      tenantId, method: 'PUT', body: { ui_mode: uiMode },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** حذف کامل شرکت با همه‌ی داده‌هایش — فقط مالک؛ confirmName باید نام دقیق شرکت باشد */
export async function deleteTenantAction(tenantId: string, confirmName: string): Promise<ActionResult<null>> {
  try {
    await apiAuthed(`/tenants/${tenantId}`, { method: 'DELETE', body: { confirm_name: confirmName } });
    revalidatePath('/tenants');
    revalidatePath('/dashboard');
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
