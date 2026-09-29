import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listCategoriesAction, listWarehousesAction } from '@/features/inventory/actions';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { GoodsMovementReport } from '@/features/inventory/reports/InventoryReports';

export const metadata = { title: 'گردش مقدار و کاردکس کالاها' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function Page({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  void sp;
  const perm = await loadPermissions(tenantId);
  if (!hasPermission(perm, 'acc:report:read')) {
    return <TenantModulePageContainer><Alert variant="warning">این گزارش فقط برای کاربران با دسترسی حسابداری است.</Alert></TenantModulePageContainer>;
  }
  const wh = await listWarehousesAction(tenantId);
  const warehouses = wh.status === 'success' ? wh.data.filter((w) => w.is_active) : [];
  const cats = await listCategoriesAction(tenantId);
  const categories = cats.status === 'success' ? cats.data : [];
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">گردش مقدار و کاردکس کالاها</h1>
      </div>
      <GoodsMovementReport tenantId={tenantId} warehouses={warehouses} categories={categories} accounting />
    </TenantModulePageContainer>
  );
}
