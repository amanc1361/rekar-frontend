import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listBanksAction } from '@/features/treasury/actions';
import { listDimensionTypesAction, listFloatingSubsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { NewChequeClient } from './NewChequeClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ direction?: 'received' | 'issued' }>;
};

export const metadata = { title: 'ثبت چک جدید' };

export default async function NewChequePage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  // یافتن dimension_type های مشتری و تامین‌کننده
  const dimsR = await listDimensionTypesAction(tenantId);
  if (dimsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{dimsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const customerDim = dimsR.data.find((d) => d.code === 'customer');
  const supplierDim = dimsR.data.find((d) => d.code === 'supplier');

  const [customersR, suppliersR, bankAccountsR] = await Promise.all([
    customerDim
      ? listFloatingSubsAction(tenantId, { dimension_type_id: customerDim.id })
      : Promise.resolve({ status: 'success' as const, data: [] }),
    supplierDim
      ? listFloatingSubsAction(tenantId, { dimension_type_id: supplierDim.id })
      : Promise.resolve({ status: 'success' as const, data: [] }),
    listBanksAction(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <NewChequeClient
        tenantId={tenantId}
        initialDirection={sp.direction || 'received'}
        customers={customersR.status === 'success' ? customersR.data : []}
        suppliers={suppliersR.status === 'success' ? suppliersR.data : []}
        bankAccounts={bankAccountsR.status === 'success' ? bankAccountsR.data.filter((a) => a.is_active) : []}
      />
    </TenantModulePageContainer>
  );
}
