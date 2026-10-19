import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { loadPermissions } from '@/features/rbac/server/guard';
import { shopSettingsAction } from '@/features/shop/actions';
import { ProductsManager } from '@/features/shop/ProductsManager';

export const metadata = { title: 'کالاهای فروشگاه' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [perms, st] = await Promise.all([loadPermissions(tenantId), shopSettingsAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold">کالاهای فروشگاه</h1>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">کالاهایی که در فروشگاه آنلاین نمایش داده می‌شوند — کالای بی‌قیمت یا ناموجود قابل خرید نیست.</p>
      <ProductsManager tenantId={tenantId} canEdit={perms.isOwner || perms.permissions.has('store:storefront:manage')}
        warehouseSet={st.status === 'success' && !!st.data.warehouse_id} />
    </TenantModulePageContainer>
  );
}
