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
