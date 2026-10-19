import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { getReconciliationAction } from '@/features/treasury/core/actions';
import { ReconciliationWorkspace } from '@/features/treasury/reconciliation/ReconciliationWorkspace';

export const metadata = { title: 'تطبیق بانکی' };

export default async function ReconciliationDetailPage({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  await requirePermission(tenantId, 'treasury:read');
  const [ctx, r] = await Promise.all([loadPermissions(tenantId), getReconciliationAction(tenantId, id)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">تطبیق بانکی</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert>
        : <ReconciliationWorkspace tenantId={tenantId} initial={r.data} canManage={hasPermission(ctx, 'treasury:reconcile:manage')} />}
    </TenantModulePageContainer>
  );
}
