import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { shopOrderAction } from '@/features/shop/actions';
import { OrderDetail } from '@/features/shop/OrderDetail';

export const metadata = { title: 'جزئیات سفارش' };

export default async function Page({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  const r = await shopOrderAction(tenantId, id);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mt-2">{r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <OrderDetail tenantId={tenantId} order={r.data} />}</div>
    </TenantModulePageContainer>
  );
}
