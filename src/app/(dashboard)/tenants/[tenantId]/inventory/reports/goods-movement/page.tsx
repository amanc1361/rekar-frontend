import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listWarehousesAction } from '@/features/inventory/actions';
import { Alert } from '@/components/ui';
import { GoodsMovementClient } from './GoodsMovementClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'گزارش گردش کالا' };

export default async function GoodsMovementReportPage({ params }: Props) {
  const { tenantId } = await params;
  const warehousesResult = await listWarehousesAction(tenantId);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mt-1 mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-1">
          گزارش گردش کالا
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          خلاصه‌ی حرکات کالاها در یک بازه: موجودی اول دوره، ورود، خروج و موجودی پایان دوره
        </p>
      </div>

      {warehousesResult.status === 'error' ? (
        <Alert variant="danger">{warehousesResult.message}</Alert>
      ) : (
        <GoodsMovementClient
          tenantId={tenantId}
          warehouses={warehousesResult.data}
        />
      )}
    </TenantModulePageContainer>
  );
}
