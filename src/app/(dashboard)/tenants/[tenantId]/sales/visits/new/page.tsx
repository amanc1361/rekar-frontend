import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listAgentsAction } from '@/features/agents/actions';
import { listCustomersAction } from '@/features/sales/actions';
import { NewVisitClient } from './NewVisitClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function NewVisitPage({ params }: Props) {
  const { tenantId } = await params;
  const [agentsR, customersR] = await Promise.all([
    listAgentsAction(tenantId, { type: 'visitor', only_active: true }),
    listCustomersAction(tenantId),
  ]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <NewVisitClient
        tenantId={tenantId}
        agents={agentsR.status === 'success' ? agentsR.data : []}
        customers={customersR.status === 'success' ? customersR.data : []}
      />
    </TenantModulePageContainer>
  );
}
