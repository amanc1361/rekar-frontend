import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { LowStockReport } from '@/features/inventory/reports/InventoryReports';

export const metadata = { title: 'کالاهای رسیده به نقطه سفارش' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function Page({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  void sp;

  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">کالاهای رسیده به نقطه سفارش</h1>
      </div>
      <LowStockReport tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
