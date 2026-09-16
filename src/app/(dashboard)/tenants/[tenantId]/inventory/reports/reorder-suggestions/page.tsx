import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listWarehousesAction } from '@/features/inventory/actions';
import { ReorderSuggestionsClient } from './ReorderSuggestionsClient';

type Props = { params: Promise<{ tenantId: string }> };
export const metadata = { title: 'پیشنهاد سفارش خرید' };

export default async function ReorderSuggestionsPage({ params }: Props) {
  const { tenantId } = await params;
  const wh = await listWarehousesAction(tenantId);
  const warehouses = wh.status === 'success' ? wh.data : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">پیشنهاد سفارش خرید</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        بر اساس سرعت فروش واقعی — نه فقط نقطه‌ی سفارش. کالاهایی که با روند فعلی
        تا افق پوشش تمام می‌شوند، با مقدار پیشنهادی نمایش داده می‌شوند.
      </p>
      <ReorderSuggestionsClient tenantId={tenantId} warehouses={warehouses} />
    </TenantModulePageContainer>
  );
}
