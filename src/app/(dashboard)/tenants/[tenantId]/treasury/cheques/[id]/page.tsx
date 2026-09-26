import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listBanksAction } from '@/features/treasury/actions';
import { getChequeAction, listChequeEventsAction, listDimensionTypesAction, listFloatingSubsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { ChequeDetailClient } from './ChequeDetailClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'جزئیات چک' };

export default async function ChequeDetailPage({ params }: Props) {
  const { tenantId, id } = await params;

  const chequeR = await getChequeAction(tenantId, id);
  if (chequeR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{chequeR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const [eventsR, banksR, dimsR] = await Promise.all([
    listChequeEventsAction(tenantId, id),
    listBanksAction(tenantId),
    listDimensionTypesAction(tenantId),
  ]);

  // لیست تامین‌کنندگان برای ظهرنویسی
  let suppliers: any[] = [];
  if (dimsR.status === 'success') {
    const supplierDim = dimsR.data.find((d) => d.code === 'supplier');
    if (supplierDim) {
      const r = await listFloatingSubsAction(tenantId, { dimension_type_id: supplierDim.id });
      if (r.status === 'success') suppliers = r.data;
    }
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <ChequeDetailClient
        tenantId={tenantId}
        cheque={chequeR.data}
        initialEvents={eventsR.status === 'success' ? eventsR.data : []}
        bankAccounts={banksR.status === 'success' ? banksR.data.filter((b) => b.is_active) : []}
        suppliers={suppliers}
      />
    </TenantModulePageContainer>
  );
}
