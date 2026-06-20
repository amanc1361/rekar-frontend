import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listAttributionsAction, listAgentsAction } from '@/features/agents/actions';
import { listCustomersAction } from '@/features/sales/actions';
import { AttributionsClient } from './AttributionsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function AttributionsPage({ params }: Props) {
  const { tenantId } = await params;
  const [listR, agentsR, customersR] = await Promise.all([
    listAttributionsAction(tenantId),
    listAgentsAction(tenantId, { type: 'marketer', only_active: true }),
    listCustomersAction(tenantId),
  ]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <AttributionsClient
        tenantId={tenantId}
        initialList={listR.status === 'success' ? listR.data : []}
        marketers={agentsR.status === 'success' ? agentsR.data : []}
        customers={customersR.status === 'success' ? customersR.data : []}
      />
    </TenantModulePageContainer>
  );
}
