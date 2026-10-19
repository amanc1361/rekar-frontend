import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { storeDashboardAction } from '@/features/store/reports/actions';
import { currentMonth } from '@/features/store/reports/period';
import { StoreDashboard } from '@/features/store/reports/StoreDashboard';

export const metadata = { title: 'پیشخوان فروشگاه' };

export default async function StoreDashboardPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const m = currentMonth();
  const r = await storeDashboardAction(tenantId, m.today, m.monthStart);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">پیشخوان فروشگاه</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <StoreDashboard tenantId={tenantId} data={r.data} />}
    </TenantModulePageContainer>
  );
}
