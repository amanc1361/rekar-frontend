import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getRuleAction } from '@/features/notification/actions';
import { Alert } from '@/components/ui';
import { RuleFormClient } from '../../new/RuleFormClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'ویرایش قانون' };

export default async function EditRulePage({ params }: Props) {
  const { tenantId, id } = await params;
  const r = await getRuleAction(tenantId, id);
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
      <RuleFormClient tenantId={tenantId} mode="edit" initialRule={r.data} />
    </TenantModulePageContainer>
  );
}
