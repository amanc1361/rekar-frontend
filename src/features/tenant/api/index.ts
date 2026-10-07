import { apiFetch } from '@/lib/api';
import type {
  Tenant, TenantWithDetails, TenantMember,
  TenantInvitation, SeatUsage, CreateMemberInput,
} from '@/types/api';

export type TenantListItem = {
  tenant: Tenant;
  is_owner: boolean;
  active_modules: string[];
};

export async function listTenantsApi(accessToken: string): Promise<TenantListItem[]> {
  return apiFetch<TenantListItem[]>('/tenants', { accessToken });
}

export async function createTenantApi(
  accessToken: string,
  input: {
    name: string;
    legal_name?: string;
    national_id?: string;
    tax_id?: string;
    base_currency_code: string;
    fiscal_year_start: number;
    date_format: 'jalali' | 'gregorian';
    language: 'fa' | 'en';
    timezone: string;
  }
): Promise<{ tenant: Tenant }> {
  return apiFetch<{ tenant: Tenant }>('/tenants', {
    method: 'POST',
    body: input,
    accessToken,
  });
}

export async function getTenantApi(
  accessToken: string,
  tenantId: string
): Promise<TenantWithDetails> {
  return apiFetch<TenantWithDetails>(`/tenants/${tenantId}`, {
    accessToken,
    tenantId,
  });
}

export async function listMembersApi(
  accessToken: string,
  tenantId: string,
  page = 1,
  perPage = 20
): Promise<TenantMember[]> {
  return apiFetch<TenantMember[]>(`/tenants/${tenantId}/members`, {
    accessToken,
    tenantId,
    query: { page, per_page: perPage },
  });
}

// SmartInvite response: { kind: 'added'|'invited', member?, invitation?, message }
export type SmartInviteResult = {
  kind: 'added' | 'invited';
  message: string;
  member?: TenantMember;
  invitation?: TenantInvitation;
};

export async function inviteMemberApi(
  accessToken: string,
  tenantId: string,
  input: { phone?: string; email?: string; full_name?: string; channel?: 'sms' | 'email'; role_ids: string[] }
): Promise<SmartInviteResult> {
  return apiFetch<SmartInviteResult>(`/tenants/${tenantId}/members/invite`, {
    method: 'POST',
    body: input,
    accessToken,
    tenantId,
  });
}

// ساخت مستقیم کاربر با رمز عبور (مالک) — POST /members
export async function createMemberApi(
  accessToken: string,
  tenantId: string,
  input: CreateMemberInput
): Promise<TenantMember> {
  return apiFetch<TenantMember>(`/tenants/${tenantId}/members`, {
    method: 'POST',
    body: input,
    accessToken,
    tenantId,
  });
}

// سقف/مصرف کاربران اشتراک — GET /members/seats
export async function getSeatsApi(
  accessToken: string,
  tenantId: string
): Promise<SeatUsage> {
  return apiFetch<SeatUsage>(`/tenants/${tenantId}/members/seats`, {
    accessToken,
    tenantId,
  });
}

// لیست دعوت‌نامه‌ها — GET /invitations (token/accept_path فقط برای در انتظار)
export async function listInvitationsApi(
  accessToken: string,
  tenantId: string
): Promise<TenantInvitation[]> {
  return apiFetch<TenantInvitation[]>(`/tenants/${tenantId}/invitations`, {
    accessToken,
    tenantId,
  });
}

// لغو دعوت‌نامه — DELETE /invitations/{invitationId}
export async function revokeInvitationApi(
  accessToken: string,
  tenantId: string,
  invitationId: string
): Promise<void> {
  return apiFetch<void>(`/tenants/${tenantId}/invitations/${invitationId}`, {
    method: 'DELETE',
    accessToken,
    tenantId,
  });
}

export async function removeMemberApi(
  accessToken: string,
  tenantId: string,
  memberId: string
): Promise<void> {
  return apiFetch<void>(`/tenants/${tenantId}/members/${memberId}`, {
    method: 'DELETE',
    accessToken,
    tenantId,
  });
}

// ─── Update tenant info ──────────────────────────────────────────
export async function updateTenantApi(
  accessToken: string,
  tenantId: string,
  input: {
    name?: string;
    legal_name?: string;
    national_id?: string;
    tax_id?: string;
    logo_url?: string;
  }
): Promise<Tenant> {
  return apiFetch<Tenant>(`/tenants/${tenantId}/info`, {
    method: 'PATCH',
    body: input,
    accessToken,
    tenantId,
  });
}

// ─── Update settings ─────────────────────────────────────────────
export async function updateSettingsApi(
  accessToken: string,
  tenantId: string,
  input: {
    base_currency_code?: string;
    fiscal_year_start?: number;
    date_format?: 'jalali' | 'gregorian';
    language?: 'fa' | 'en';
    timezone?: string;
    decimal_places?: number;
  }
): Promise<unknown> {
  return apiFetch(`/tenants/${tenantId}/settings`, {
    method: 'PUT',
    body: input,
    accessToken,
    tenantId,
  });
}

// ─── Upload logo (multipart) ─────────────────────────────────────
// از فِچ مستقیم استفاده می‌کنیم چون multipart است
export async function uploadLogoApi(
  accessToken: string,
  tenantId: string,
  file: File
): Promise<Tenant> {
  const formData = new FormData();
  formData.append('logo', file);

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const response = await fetch(`${apiURL}/tenants/${tenantId}/logo`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Tenant-ID': tenantId,
    },
    body: formData,
  });
  if (!response.ok) {
    let msg = 'خطا در آپلود لوگو';
    try {
      const data = await response.json();
      msg = data?.error?.message ?? data?.message ?? msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  return response.json();
}
