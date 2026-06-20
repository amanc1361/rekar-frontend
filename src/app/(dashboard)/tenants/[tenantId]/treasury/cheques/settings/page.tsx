import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getChequeSettingsAction, listAccountsAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { ChequeSettingsClient } from './ChequeSettingsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'تنظیمات چک' };

export default async function ChequeSettingsPage({ params }: Props) {
  const { tenantId } = await params;

  const [settingsR, accountsR] = await Promise.all([
    getChequeSettingsAction(tenantId),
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
      <ChequeSettingsClient
        tenantId={tenantId}
        initialSettings={settingsR.data}
        accounts={accountsR.status === 'success' ? accountsR.data : []}
      />
    </TenantModulePageContainer>
  );
}
