import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getAgentAction, listRulesAction } from '@/features/agents/actions';
import { RulesClient } from './RulesClient';

type Props = {
  params: Promise<{ tenantId: string; agentId: string }>;
};

export default async function AgentRulesPage({ params }: Props) {
  const { tenantId, agentId } = await params;
  const [agentR, rulesR] = await Promise.all([
    getAgentAction(tenantId, agentId),
    listRulesAction(tenantId, agentId),
  ]);
  if (agentR.status === 'error') notFound();

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <RulesClient
        tenantId={tenantId}
        agent={agentR.data}
        initialRules={rulesR.status === 'success' ? rulesR.data : []}
      />
    </TenantModulePageContainer>
  );
}
