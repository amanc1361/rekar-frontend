import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getOrderAction, listIssuesByOrderAction, listReceiptsByOrderAction, orderBOMAction,
} from '@/features/manufacturing/actions';
import { Alert } from '@/components/ui';
import { OrderDetailClient } from './OrderDetailClient';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'سفارش تولید' };

export default async function OrderDetailPage({ params }: Props) {
  const { tenantId, id } = await params;

  const [orderR, issuesR, receiptsR, whR] = await Promise.all([
    getOrderAction(tenantId, id),
    listIssuesByOrderAction(tenantId, id),
    listReceiptsByOrderAction(tenantId, id),
    listWarehousesAction(tenantId),
  ]);

  if (orderR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{orderR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  // برای نمایش مواد لازم، BOM را هم می‌گیریم
  const bomR = await orderBOMAction(tenantId, id);
  const bom = bomR.status === 'success' ? bomR.data.bom : null;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <OrderDetailClient
        tenantId={tenantId}
        order={orderR.data}
        bom={bom}
        initialIssues={issuesR.status === 'success' ? issuesR.data : []}
        initialReceipts={receiptsR.status === 'success' ? receiptsR.data : []}
        warehouses={whR.status === 'success' ? whR.data.filter((w) => w.is_active).map((w) => ({ id: w.id, name: w.name, sale_blocked: w.sale_blocked })) : []}
      />
    </TenantModulePageContainer>
  );
}
