import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { TransfersList } from '@/features/treasury/transfers/TransfersList';

export const metadata = { title: 'انتقال وجه داخلی' };

export default async function TransfersPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'treasury:read');
  const ctx = await loadPermissions(tenantId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">انتقال وجه داخلی</h1>
      <TransfersList tenantId={tenantId} canCreate={hasPermission(ctx, 'treasury:transfer:create')} />
    </TenantModulePageContainer>
  );
}
