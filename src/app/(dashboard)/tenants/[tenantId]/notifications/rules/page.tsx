import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listRulesAction } from '@/features/notification/actions';
import { Alert } from '@/components/ui';
import { RulesListClient } from './RulesListClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'قوانین خودکار اعلانات' };

export default async function RulesPage({ params }: Props) {
  const { tenantId } = await params;

  const r = await listRulesAction(tenantId);
  if (r.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{r.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <RulesListClient tenantId={tenantId} initialRules={r.data} />
    </TenantModulePageContainer>
  );
}
