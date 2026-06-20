import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getStockCountAction } from '@/features/inventory/actions';
import { StockCountDetailClient } from './StockCountDetailClient';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export const metadata = { title: 'جزئیات انبارگردانی' };

export default async function StockCountDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getStockCountAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger" className="mt-4">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <StockCountDetailClient tenantId={tenantId} initialCount={result.data} />
    </TenantModulePageContainer>
  );
}
