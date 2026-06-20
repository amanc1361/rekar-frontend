import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { AgentForm } from '@/features/agents/components/AgentForm';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function NewAgentPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <div className="space-y-5">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-xl font-bold">ویزیتور جدید</h1>
        <AgentForm tenantId={tenantId} mode="create" />
      </div>
    </TenantModulePageContainer>
  );
}
