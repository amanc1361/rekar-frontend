import { notFound, redirect } from 'next/navigation';
import { getMyPermissionsAction } from '@/features/rbac/actions';
import { getTenantAction } from '@/features/tenant/actions';
import type { TenantWithDetails } from '@/types/api';

/**
 * loadPermissions — همه permissions کاربر در یک شرکت رو لود می‌کنه
 * در server component‌ها استفاده میشه
 */
export async function loadPermissions(tenantId: string): Promise<{
  permissions: Set<string>;
  isOwner: boolean;
  tenantDetails: TenantWithDetails | null;
}> {
  const [permsResult, tenantResult] = await Promise.all([
    getMyPermissionsAction(tenantId),
    getTenantAction(tenantId),
  ]);
  const permissions = new Set<string>(
    permsResult.status === 'success' ? permsResult.data.permissions : []
  );
  const isOwner = tenantResult.status === 'success' ? tenantResult.data.is_owner : false;
  const tenantDetails = tenantResult.status === 'success' ? tenantResult.data : null;
  return { permissions, isOwner, tenantDetails };
}

/**
 * hasPermission — بررسی یک permission code خاص
 */
export function hasPermission(
  ctx: { permissions: Set<string>; isOwner: boolean },
  code: string
): boolean {
  if (ctx.isOwner) return true;
  if (ctx.permissions.has('*')) return true;
  return ctx.permissions.has(code);
}

export function hasAny(
  ctx: { permissions: Set<string>; isOwner: boolean },
  codes: string[]
): boolean {
  return codes.some((c) => hasPermission(ctx, c));
}

export function hasAll(
  ctx: { permissions: Set<string>; isOwner: boolean },
  codes: string[]
): boolean {
  return codes.every((c) => hasPermission(ctx, c));
}

/**
 * requirePermission — اگر permission نباشه، redirect به hub ماژول
 * استفاده در ابتدای page.tsx server components
 */
export async function requirePermission(
  tenantId: string,
  code: string,
  redirectTo?: string
): Promise<void> {
  const ctx = await loadPermissions(tenantId);
  if (!hasPermission(ctx, code)) {
    if (redirectTo) {
      redirect(redirectTo);
    }
    // پیش‌فرض: 404
    notFound();
  }
}

/**
 * requireAny — اگر هیچ‌کدوم از permissions نباشه، redirect/notFound
 */
export async function requireAny(
  tenantId: string,
  codes: string[],
  redirectTo?: string
): Promise<void> {
  const ctx = await loadPermissions(tenantId);
  if (!hasAny(ctx, codes)) {
    if (redirectTo) {
      redirect(redirectTo);
    }
    notFound();
  }
}

/**
 * requireOwner — فقط owner شرکت
 */
export async function requireOwner(tenantId: string): Promise<void> {
  const ctx = await loadPermissions(tenantId);
  if (!ctx.isOwner) notFound();
}
