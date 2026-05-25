import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getChequeAction } from '@/features/treasury/actions';
import { ChequeDetailClient } from './ChequeDetailClient';
import { requirePermission } from '@/features/rbac/server/guard';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export default async function ChequeDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  await requirePermission(tenantId, 'treasury:cheque:read', `/tenants/${tenantId}`);
  const r = await getChequeAction(tenantId, id);
  if (r.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold mt-1">چک</h1>
        </div>
        <Alert variant="danger">{r.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <ChequeDetailClient tenantId={tenantId} initial={r.data} />
    </TenantModulePageContainer>
  );
}
