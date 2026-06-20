import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getAgentAction } from '@/features/agents/actions';
import { AgentForm } from '@/features/agents/components/AgentForm';

type Props = {
  params: Promise<{ tenantId: string; agentId: string }>;
};

export default async function EditAgentPage({ params }: Props) {
  const { tenantId, agentId } = await params;
  const result = await getAgentAction(tenantId, agentId);
  if (result.status === 'error') notFound();

  return (
    <TenantModulePageContainer>
      <div className="space-y-5">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-xl font-bold">ویرایش ویزیتور: {result.data.full_name}</h1>
        <AgentForm tenantId={tenantId} mode="edit" initial={result.data} />
      </div>
    </TenantModulePageContainer>
  );
}
