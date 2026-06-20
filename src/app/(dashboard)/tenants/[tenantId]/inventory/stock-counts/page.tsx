import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listStockCountsAction, listWarehousesAction } from '@/features/inventory/actions';
import { StockCountsClient } from './StockCountsClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'انبارگردانی' };

export default async function StockCountsPage({ params }: Props) {
  const { tenantId } = await params;
  const [countsResult, whResult] = await Promise.all([
    listStockCountsAction(tenantId),
    listWarehousesAction(tenantId),
  ]);

  const counts = countsResult.status === 'success' ? countsResult.data : [];
  const warehouses = whResult.status === 'success' ? whResult.data : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">انبارگردانی</h1>
      <p className="text-sm text-[var(--text-muted)] mb-6">
        شمارش فیزیکی موجودی و ثبت خودکار سند تعدیل برای مغایرت‌ها
      </p>
      {countsResult.status === 'error' && <Alert variant="danger" className="mb-4">{countsResult.message}</Alert>}
      <StockCountsClient tenantId={tenantId} initialCounts={counts} warehouses={warehouses} />
    </TenantModulePageContainer>
  );
}
