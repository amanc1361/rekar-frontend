import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCountsAction } from '@/features/fixedassets/actions';
import { CountsList } from '@/features/fixedassets/components/Counts';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'شمارش فیزیکی اموال' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [base, counts] = await Promise.all([loadBase(tenantId), listCountsAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold">شمارش فیزیکی اموال</h1>
      <p className="mb-5 text-sm text-[var(--text-tertiary)]">کنترل وجود و وضعیت دارایی‌ها در هر محل</p>
      <CountsList tenantId={tenantId} counts={counts.status === 'success' ? counts.data : []} locations={base.locations} canManage={base.can.counts} />
    </TenantModulePageContainer>
  );
}
