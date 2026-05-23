import { apiFetch } from '@/lib/api';
import type { Tenant, TenantWithDetails, TenantMember } from '@/types/api';

export type TenantListItem = {
  tenant: Tenant;
  is_owner: boolean;
  active_modules: string[];
};

export type TenantListApiItem = TenantListItem | (Tenant & {
  is_owner?: boolean;
  active_modules?: string[];
});

export async function listTenantsApi(accessToken: string): Promise<TenantListItem[]> {
  const items = await apiFetch<TenantListApiItem[]>('/tenants', { accessToken });
  return items.map(normalizeTenantListItem);
}

export function normalizeTenantListItem(item: TenantListApiItem): TenantListItem {
  if ('tenant' in item) return item;

  return {
    tenant: item,
    is_owner: item.is_owner ?? false,
    active_modules: item.active_modules ?? [],
  };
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

export async function inviteMemberApi(
  accessToken: string,
  tenantId: string,
  email: string
): Promise<TenantMember> {
  return apiFetch<TenantMember>(`/tenants/${tenantId}/members/invite`, {
    method: 'POST',
    body: { email },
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
