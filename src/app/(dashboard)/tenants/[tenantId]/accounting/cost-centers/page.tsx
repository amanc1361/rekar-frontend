import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCostCentersAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { CostCentersClient } from './CostCentersClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'مراکز هزینه' };

export default async function CostCentersPage({ params }: Props) {
  const { tenantId } = await params;
  const r = await listCostCentersAction(tenantId);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      {r.status === 'error' ? (
        <Alert variant="danger">{r.message}</Alert>
      ) : (
        <CostCentersClient tenantId={tenantId} initial={r.data} />
      )}
    </TenantModulePageContainer>
  );
}
