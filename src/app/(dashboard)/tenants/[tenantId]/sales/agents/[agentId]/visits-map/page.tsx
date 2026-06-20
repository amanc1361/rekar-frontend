import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getAgentAction, listVisitsAction } from '@/features/agents/actions';
import { VisitsMapClient } from './VisitsMapClient';

type Props = {
  params: Promise<{ tenantId: string; agentId: string }>;
};

export default async function AgentVisitsMapPage({ params }: Props) {
  const { tenantId, agentId } = await params;
  // 7 روز اخیر را load می‌کنیم
  const to = new Date().toISOString().slice(0, 10);
  const fromD = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [agentR, visitsR] = await Promise.all([
    getAgentAction(tenantId, agentId),
    listVisitsAction(tenantId, { agent_id: agentId, from_date: fromD, to_date: to }),
  ]);
  if (agentR.status === 'error') notFound();

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <VisitsMapClient
        tenantId={tenantId}
        agent={agentR.data}
        initialVisits={visitsR.status === 'success' ? visitsR.data : []}
        initialFrom={fromD}
        initialTo={to}
      />
    </TenantModulePageContainer>
  );
}
