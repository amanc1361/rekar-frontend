import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getCountAction } from '@/features/inventory/stockcount/actions';
import { StockCountDetail } from '@/features/inventory/stockcount/StockCountDetail';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export const metadata = { title: 'انبارگردانی' };

export default async function StockCountDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const r = await getCountAction(tenantId, id);
  return (
    <TenantModulePageContainer>
      <div className="mb-4"><RouteBreadcrumbs tenantId={tenantId} /></div>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <StockCountDetail tenantId={tenantId} initial={r.data} />}
    </TenantModulePageContainer>
  );
}
