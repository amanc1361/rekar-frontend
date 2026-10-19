import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listWarehousesAction } from '@/features/inventory/actions';
import { StockReport } from '@/features/inventory/reports/InventoryReports';

export const metadata = { title: 'موجودی کالا' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function Page({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  void sp;
  const wh = await listWarehousesAction(tenantId);
  const warehouses = wh.status === 'success' ? wh.data.filter((w) => w.is_active) : [];
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">موجودی کالا</h1>
      </div>
      <StockReport tenantId={tenantId} warehouses={warehouses} />
    </TenantModulePageContainer>
  );
}
