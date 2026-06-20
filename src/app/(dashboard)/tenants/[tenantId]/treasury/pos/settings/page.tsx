import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getSettingsAction } from '@/features/pos/actions';
import { listAccountsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { POSSettingsClient } from './POSSettingsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'تنظیمات POS' };

export default async function POSSettingsPage({ params }: Props) {
  const { tenantId } = await params;

  const [settingsR, accountsR] = await Promise.all([
    getSettingsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);

  if (settingsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{settingsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <POSSettingsClient
        tenantId={tenantId}
        initialSettings={settingsR.data}
        accounts={accountsR.status === 'success' ? accountsR.data : []}
      />
    </TenantModulePageContainer>
  );
}
