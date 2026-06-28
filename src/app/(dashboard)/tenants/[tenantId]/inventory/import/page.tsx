import { ProductImportClient } from '@/features/inventory/components/ProductImportClient';
import { listWarehousesAction } from '@/features/inventory/actions';
import { listFiscalYearsAction } from '@/features/accounting/actions';
import { TenantModulePageContainer } from '@/components/layout';

export const metadata = { title: 'ایمپورت کالاها از Excel' };

export default async function ProductImportPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  const [whR, fyR] = await Promise.all([
    listWarehousesAction(tenantId),
    listFiscalYearsAction(tenantId),
  ]);
  const warehouses = whR.status === 'success' ? whR.data : [];
  const fiscalYears = fyR.status === 'success' ? fyR.data : [];
  return (
    <TenantModulePageContainer>
      <ProductImportClient tenantId={tenantId} warehouses={warehouses} fiscalYears={fiscalYears} />
    </TenantModulePageContainer>
  );
}
