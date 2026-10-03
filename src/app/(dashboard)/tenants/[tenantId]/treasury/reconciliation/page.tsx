import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { ReconciliationsList } from '@/features/treasury/reconciliation/ReconciliationsList';

export const metadata = { title: 'تطبیق بانکی' };

export default async function ReconciliationPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'treasury:read');
  const ctx = await loadPermissions(tenantId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">تطبیق بانکی</h1>
      <ReconciliationsList tenantId={tenantId} canManage={hasPermission(ctx, 'treasury:reconcile:manage')} />
    </TenantModulePageContainer>
  );
}
