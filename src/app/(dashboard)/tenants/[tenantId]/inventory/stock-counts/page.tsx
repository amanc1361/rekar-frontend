import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listWarehousesAction } from '@/features/inventory/actions';
import { listCountsAction } from '@/features/inventory/stockcount/actions';
import { StockCountsList } from '@/features/inventory/stockcount/StockCountsList';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'انبارگردانی' };

export default async function StockCountsPage({ params }: Props) {
  const { tenantId } = await params;
  const [counts, wh] = await Promise.all([listCountsAction(tenantId), listWarehousesAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold text-[var(--text-primary)]">انبارگردانی</h1>
      <p className="mb-6 text-sm text-[var(--text-muted)]">شمارش فیزیکی؛ مغایرت‌ها با حواله‌ی کسری و رسید فزونی (و سند حسابداری) اصلاح می‌شوند.</p>
      {counts.status === 'error' && <Alert variant="danger" className="mb-4">{counts.message}</Alert>}
      <StockCountsList tenantId={tenantId} counts={counts.status === 'success' ? counts.data : []} warehouses={wh.status === 'success' ? wh.data : []} />
    </TenantModulePageContainer>
  );
}
