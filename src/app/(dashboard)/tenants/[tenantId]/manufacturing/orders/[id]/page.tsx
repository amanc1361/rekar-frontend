import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getOrderAction, listIssuesByOrderAction, listReceiptsByOrderAction, getBOMAction,
} from '@/features/manufacturing/actions';
import { Alert } from '@/components/ui';
import { OrderDetailClient } from './OrderDetailClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'سفارش تولید' };

export default async function OrderDetailPage({ params }: Props) {
  const { tenantId, id } = await params;

  const [orderR, issuesR, receiptsR] = await Promise.all([
    getOrderAction(tenantId, id),
    listIssuesByOrderAction(tenantId, id),
    listReceiptsByOrderAction(tenantId, id),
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
  const bomR = await getBOMAction(tenantId, orderR.data.bom_id);
  const bom = bomR.status === 'success' ? bomR.data : null;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <OrderDetailClient
        tenantId={tenantId}
        order={orderR.data}
        bom={bom}
        initialIssues={issuesR.status === 'success' ? issuesR.data : []}
        initialReceipts={receiptsR.status === 'success' ? receiptsR.data : []}
      />
    </TenantModulePageContainer>
  );
}
