import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { RuleFormClient } from './RuleFormClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'قانون جدید' };

export default async function NewRulePage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <RuleFormClient tenantId={tenantId} mode="create" />
    </TenantModulePageContainer>
  );
}
