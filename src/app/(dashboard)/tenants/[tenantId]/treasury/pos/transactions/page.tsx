import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listTransactionsAction, listDevicesAction } from '@/features/pos/actions';
import { Alert } from '@/components/ui';
import { TransactionsListClient } from './TransactionsListClient';
import type { TxStatus } from '@/features/pos/api';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ device_id?: string; status?: string; from?: string; to?: string }>;
};

export const metadata = { title: 'تراکنش‌های POS' };

export default async function TransactionsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const [txR, devicesR] = await Promise.all([
    listTransactionsAction(tenantId, {
      device_id: sp.device_id,
      status: sp.status as TxStatus | undefined,
      from: sp.from,
      to: sp.to,
      limit: 100,
    }),
    listDevicesAction(tenantId),
  ]);

  if (txR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{txR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <TransactionsListClient
        tenantId={tenantId}
        initialItems={txR.data.items}
        initialTotal={txR.data.total}
        devices={devicesR.status === 'success' ? devicesR.data : []}
        filterDeviceId={sp.device_id}
        filterStatus={sp.status as TxStatus | undefined}
        filterFrom={sp.from}
        filterTo={sp.to}
      />
    </TenantModulePageContainer>
  );
}
