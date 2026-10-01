import { getVariantAction } from '@/features/inventory/catalog/actions';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listWarehousesAction } from '@/features/inventory/actions';
import { KardexReport } from '@/features/inventory/reports/InventoryReports';

export const metadata = { title: 'کاردکس کالا' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function Page({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  void sp;
  const wh = await listWarehousesAction(tenantId);
  const warehouses = wh.status === 'success' ? wh.data.filter((w) => w.is_active) : [];
  const pr = sp.product ? await getVariantAction(tenantId, sp.product) : null;
  const initialProduct = pr && pr.status === 'success' ? pr.data : null;
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">کاردکس کالا</h1>
      </div>
      <KardexReport tenantId={tenantId} warehouses={warehouses} initialProduct={initialProduct} />
    </TenantModulePageContainer>
  );
}
