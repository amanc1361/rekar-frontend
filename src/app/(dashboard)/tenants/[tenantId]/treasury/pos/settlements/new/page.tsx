import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCashAccountOptionsAction } from '@/features/treasury/actions';
import { listTransactionsAction, listDevicesAction } from '@/features/pos/actions';

import { Alert } from '@/components/ui';
import { NewSettlementClient } from './NewSettlementClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'تسویه جدید POS' };

export default async function NewSettlementPage({ params }: Props) {
  const { tenantId } = await params;

  const [pendingTxR, devicesR, banksR] = await Promise.all([
    listTransactionsAction(tenantId, { only_pending: true, limit: 500 }),
    listDevicesAction(tenantId, true),
    listCashAccountOptionsAction(tenantId, 'bank'),
  ]);

  if (devicesR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{devicesR.message}</Alert>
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
      <NewSettlementClient
        tenantId={tenantId}
        pendingTransactions={pendingTxR.status === 'success' ? pendingTxR.data.items : []}
        devices={devicesR.data}
        bankAccounts={banksR.data}
      />
    </TenantModulePageContainer>
  );
}
