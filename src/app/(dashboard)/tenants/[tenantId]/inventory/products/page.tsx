import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { F2ShortcutLinkButton } from '@/components/keyboard/F2ShortcutLinkButton';
import { listWarehousesAction } from '@/features/inventory/actions';
import { ProductsClient } from './ProductsClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'کالاها' };

export default async function ProductsPage({ params }: Props) {
  const { tenantId } = await params;
  const warehouses = await listWarehousesAction(tenantId);
  return (
    <TenantModulePageContainer>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">کالاها</h1>
        </div>
        <F2ShortcutLinkButton href={`/tenants/${tenantId}/inventory/products/new`}>کالای جدید</F2ShortcutLinkButton>
      </div>
      {warehouses.status === 'error' ? (
        <Alert variant="danger">{warehouses.message}</Alert>
      ) : (
        <ProductsClient tenantId={tenantId} warehouses={warehouses.data.filter((w) => w.is_active)} />
      )}
    </TenantModulePageContainer>
  );
}
