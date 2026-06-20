import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listVisitsAction } from '@/features/agents/actions';
import { VisitsListClient } from './VisitsListClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function VisitsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listVisitsAction(tenantId);
  const visits = result.status === 'success' ? result.data : [];
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <VisitsListClient tenantId={tenantId} initialList={visits} />
    </TenantModulePageContainer>
  );
}
