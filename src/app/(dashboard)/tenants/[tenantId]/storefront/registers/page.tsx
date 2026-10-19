import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/pos/actions';
import { RegistersManager } from '@/features/pos/RegistersManager';
import { ScaleSettingsCard } from '@/features/pos/ScaleSettingsCard';
import { loadPermissions } from '@/features/rbac/server/guard';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { listAccountsAction } from '@/features/treasury/core/actions';
import { listPriceListsAction } from '@/features/inventory/catalog/actions';

export const metadata = { title: 'صندوق‌ها' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [regs, wh, acc, pls, perms] = await Promise.all([listRegistersAction(tenantId), listWarehousesAction(tenantId), listAccountsAction(tenantId, undefined, true), listPriceListsAction(tenantId), loadPermissions(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mb-5 mt-1"><h1 className="text-2xl font-bold">صندوق‌ها</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">هر صندوق از یک انبار کالا برمی‌دارد و دریافت‌هایش به حساب نقد و کارت‌خوان خزانه‌داری می‌رود.</p></div>
      {regs.status === 'error' ? <Alert variant="danger">{regs.message}</Alert> : (
        <RegistersManager tenantId={tenantId} registers={regs.data}
          warehouses={wh.status === 'success' ? wh.data.map((w) => ({ id: w.id, title: w.name })) : []}
          accounts={acc.status === 'success' ? acc.data : []}
          priceLists={pls.status === 'success' ? pls.data.filter((p) => p.is_active).map((p) => ({ id: p.id, title: p.title })) : []} />
      )}
      <div className="mt-6"><ScaleSettingsCard tenantId={tenantId} canEdit={perms.isOwner || perms.permissions.has('store:pos:manage')} /></div>
    </TenantModulePageContainer>
  );
}
