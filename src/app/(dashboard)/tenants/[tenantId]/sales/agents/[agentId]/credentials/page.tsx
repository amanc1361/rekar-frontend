import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getAgentAction,
  getCredentialByAgentAction,
  listAgentSessionsAction,
} from '@/features/agents/actions';
import { CredentialsClient } from './CredentialsClient';

type Props = {
  params: Promise<{ tenantId: string; agentId: string }>;
};

export default async function AgentCredentialsPage({ params }: Props) {
  const { tenantId, agentId } = await params;
  const [agentR, credR, sessR] = await Promise.all([
    getAgentAction(tenantId, agentId),
    getCredentialByAgentAction(tenantId, agentId),
    listAgentSessionsAction(tenantId, agentId),
  ]);
  if (agentR.status === 'error') notFound();

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <CredentialsClient
        tenantId={tenantId}
        agent={agentR.data}
        initialCredential={credR.status === 'success' ? credR.data : null}
        initialSessions={sessR.status === 'success' ? sessR.data : []}
      />
    </TenantModulePageContainer>
  );
}
