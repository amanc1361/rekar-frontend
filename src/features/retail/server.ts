import 'server-only';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { requireVerifiedUser } from '@/lib/auth/session';
import { loadPermissions } from '@/features/rbac/server/guard';
import { getMyEntitlementsAction, moduleStatusAction } from '@/features/subscription/actions';
import { canUseRetail, canUseRetailArea, canRunRetailOperation, retailPilotEnabled, type RetailArea, type RetailOperation } from './access';

export const loadRetailContext = cache(async (tenantId: string) => {
  const user = await requireVerifiedUser();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tenantId)) notFound();
  if (!retailPilotEnabled(tenantId, process.env.REKAR_RETAIL_TENANT_IDS)) notFound();
  const [permissions, entitlements, status] = await Promise.all([
    loadPermissions(tenantId), getMyEntitlementsAction(tenantId), moduleStatusAction(tenantId),
  ]);
  if (!permissions.tenantDetails) notFound();
  if (entitlements.status === 'error' || status.status === 'error') {
    throw new Error('دریافت وضعیت دسترسی فروشگاه ممکن نشد. دوباره تلاش کنید.');
  }
  const access = { isOwner: permissions.isOwner, permissions: permissions.permissions,
    modules: entitlements.data, activeSubscriptions: status.data.active_modules };
  if (!permissions.tenantDetails.tenant.is_active || !canUseRetail(access)) redirect('/retail?unavailable=1');
  return { user, tenant: permissions.tenantDetails.tenant, access };
});

export async function requireRetailArea(tenantId: string, area: RetailArea) {
  const context = await loadRetailContext(tenantId);
  if (!canUseRetailArea(context.access, area)) redirect(`/retail/${tenantId}?denied=1`);
  return context;
}

export async function requireRetailOperation(tenantId: string, operation: RetailOperation) {
  const context = await loadRetailContext(tenantId);
  if (!canRunRetailOperation(context.access, operation)) redirect(`/retail/${tenantId}?denied=1`);
  return context;
}
