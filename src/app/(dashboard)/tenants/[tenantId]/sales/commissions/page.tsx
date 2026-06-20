import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCommissionsAction } from '@/features/agents/actions';
import { CommissionsListClient } from './CommissionsListClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function CommissionsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listCommissionsAction(tenantId);
  const commissions = result.status === 'success' ? result.data : [];
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <CommissionsListClient tenantId={tenantId} initialList={commissions} />
    </TenantModulePageContainer>
  );
}
