import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCashAccountOptionsAction } from '@/features/treasury/actions';
import { listAccountsAction } from '@/features/accounting/actions';
import { getDeviceAction } from '@/features/pos/actions';
import { Alert } from '@/components/ui';
import { DeviceFormClient } from '../../new/DeviceFormClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'ویرایش دستگاه POS' };

export default async function EditDevicePage({ params }: Props) {
  const { tenantId, id } = await params;
  const [deviceR, banksR, accountsR] = await Promise.all([
    getDeviceAction(tenantId, id),
    listCashAccountOptionsAction(tenantId, 'bank'),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);

  if (deviceR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{deviceR.message}</Alert>
      </TenantModulePageContainer>
    );
  }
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
        mode="edit"
        initialDevice={deviceR.data}
        bankAccounts={banksR.data}
        ledgerAccounts={accountsR.status === 'success' ? accountsR.data : []}
      />
    </TenantModulePageContainer>
  );
}
