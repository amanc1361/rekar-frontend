import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listCategoriesAction, listWarehousesAction } from '@/features/inventory/actions';
import { GoodsMovementReport } from '@/features/inventory/reports/InventoryReports';

export const metadata = { title: 'گردش کالا' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function Page({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  void sp;
  const wh = await listWarehousesAction(tenantId);
  const warehouses = wh.status === 'success' ? wh.data.filter((w) => w.is_active) : [];
  const cats = await listCategoriesAction(tenantId);
  const categories = cats.status === 'success' ? cats.data : [];
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">گردش کالا</h1>
      </div>
      <GoodsMovementReport tenantId={tenantId} warehouses={warehouses} categories={categories} accounting={false} />
    </TenantModulePageContainer>
  );
}
