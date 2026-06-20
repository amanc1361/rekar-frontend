/**
 * RBAC API — endpoint های مدیریت نقش‌ها و دسترسی‌ها
 */
import { apiFetch } from '@/lib/api';
import type {
  Role, Permission, RoleDetail, MemberRoles,
} from '@/types/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ── Permissions ──────────────────────────────────────────────────

// GET /permissions?module=ACC
// نکته: این endpoint tenantId نمی‌خواد، فقط authMW دارد
export async function listPermissionsApi(
  accessToken: string,
  moduleCode?: string
): Promise<Permission[]> {
  return apiFetch<Permission[]>('/permissions', {
    accessToken,
    query: moduleCode ? { module: moduleCode } : undefined,
  });
}

// ── Roles ────────────────────────────────────────────────────────

export async function listRolesApi(args: AuthArgs): Promise<Role[]> {
  return apiFetch<Role[]>(`/tenants/${args.tenantId}/roles`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function getRoleApi(args: AuthArgs, roleId: string): Promise<RoleDetail> {
  return apiFetch<RoleDetail>(`/tenants/${args.tenantId}/roles/${roleId}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function createRoleApi(
  args: AuthArgs,
  input: { name: string; description?: string }
): Promise<Role> {
  return apiFetch<Role>(`/tenants/${args.tenantId}/roles`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function updateRoleApi(
  args: AuthArgs,
  roleId: string,
  input: { name: string; description?: string }
): Promise<Role> {
  return apiFetch<Role>(`/tenants/${args.tenantId}/roles/${roleId}`, {
    method: 'PUT',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteRoleApi(args: AuthArgs, roleId: string): Promise<void> {
  return apiFetch<void>(`/tenants/${args.tenantId}/roles/${roleId}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function assignPermissionsApi(
  args: AuthArgs,
  roleId: string,
  permissionCodes: string[]
): Promise<RoleDetail> {
  return apiFetch<RoleDetail>(
    `/tenants/${args.tenantId}/roles/${roleId}/permissions`,
    {
      method: 'PUT',
      accessToken: args.accessToken,
      tenantId: args.tenantId,
      body: { permission_codes: permissionCodes },
    }
  );
}

// ── Member Roles ─────────────────────────────────────────────────

export async function getMemberRolesApi(
  args: AuthArgs,
  memberId: string
): Promise<MemberRoles> {
  return apiFetch<MemberRoles>(
    `/tenants/${args.tenantId}/members/${memberId}/roles`,
    {
      accessToken: args.accessToken,
      tenantId: args.tenantId,
    }
  );
}

export async function assignRolesToMemberApi(
  args: AuthArgs,
  memberId: string,
  roleIds: string[]
): Promise<MemberRoles> {
  return apiFetch<MemberRoles>(
    `/tenants/${args.tenantId}/members/${memberId}/roles`,
    {
      method: 'PUT',
      accessToken: args.accessToken,
      tenantId: args.tenantId,
      body: { role_ids: roleIds },
    }
  );
}

// ── Member-Level Permissions ──────────────────────────────────

export async function getMemberPermissionsApi(args: AuthArgs, memberId: string): Promise<Array<{ permission_code: string; granted: boolean }>> {
  return apiFetch(`/tenants/${args.tenantId}/members/${memberId}/permissions`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function setMemberPermissionsApi(
  args: AuthArgs,
  memberId: string,
  grants: string[],
  denies: string[]
): Promise<{ ok: boolean }> {
  return apiFetch(`/tenants/${args.tenantId}/members/${memberId}/permissions`, {
    method: 'PUT',
    accessToken: args.accessToken, tenantId: args.tenantId,
    body: { grants, denies },
  });
}

export async function getMemberEffectivePermissionsApi(
  args: AuthArgs,
  memberId: string
): Promise<{ permissions: string[] }> {
  return apiFetch(`/tenants/${args.tenantId}/members/${memberId}/effective-permissions`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getMyPermissionsApi(args: AuthArgs): Promise<{ permissions: string[] }> {
  return apiFetch(`/tenants/${args.tenantId}/my-permissions`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export type PermissionMatrixRow = {
  tenant_member_id: string;
  user_id: string;
  user_name: string;
  user_phone: string;
  email: string;
  is_owner: boolean;
  roles: Array<{ id: string; name: string; is_system: boolean }>;
  effective_permissions: string[];
  direct_grants: string[];
  direct_denies: string[];
};

export async function getPermissionMatrixApi(args: AuthArgs): Promise<PermissionMatrixRow[]> {
  return apiFetch(`/tenants/${args.tenantId}/permission-matrix`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}
