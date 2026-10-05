import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCashAccountOptionsAction } from '@/features/treasury/actions';
import { listAccountsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { DeviceFormClient } from './DeviceFormClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'دستگاه POS جدید' };

export default async function NewDevicePage({ params }: Props) {
  const { tenantId } = await params;
  const [banksR, accountsR] = await Promise.all([
    listCashAccountOptionsAction(tenantId, 'bank'),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);

  if (banksR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{banksR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <DeviceFormClient
        tenantId={tenantId}
        mode="create"
        bankAccounts={banksR.data}
        ledgerAccounts={accountsR.status === 'success' ? accountsR.data : []}
      />
    </TenantModulePageContainer>
  );
}
