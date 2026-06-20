import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listAgentsAction } from '@/features/agents/actions';
import { AgentsListClient } from './AgentsListClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function AgentsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listAgentsAction(tenantId);
  const agents = result.status === 'success' ? result.data : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <AgentsListClient tenantId={tenantId} initialAgents={agents} />
    </TenantModulePageContainer>
  );
}
