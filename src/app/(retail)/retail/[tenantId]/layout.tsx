import { loadRetailContext } from '@/features/retail/server';
import { canUseRetailArea, RETAIL_AREAS, type RetailArea } from '@/features/retail/access';
import { RetailShell } from '@/features/retail/RetailShell';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const { tenant, access, user } = await loadRetailContext(tenantId);
  const areas = (Object.keys(RETAIL_AREAS) as RetailArea[]).filter((area) => canUseRetailArea(access, area));
  return <PermissionsProvider permissions={[...access.permissions]} isOwner={access.isOwner}>
    <RetailShell tenantId={tenantId} tenantName={tenant.name} userName={user.full_name} areas={areas}>{children}</RetailShell>
  </PermissionsProvider>;
}
