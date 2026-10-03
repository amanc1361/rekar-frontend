import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import type { ReportKind } from '@/features/store/reports/actions';
import { StoreReports } from '@/features/store/reports/StoreReports';

export const metadata = { title: 'گزارش‌های فروشگاه' };

export default async function StoreReportsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const perm = await loadPermissions(tenantId);
  const kinds = (['sale', 'purchase'] as ReportKind[]).filter((k) => hasPermission(perm, `store:${k}:read`));
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">گزارش‌های فروشگاه</h1>
      {kinds.length === 0 ? <Alert variant="warning">به گزارش‌های فروش و خرید دسترسی ندارید.</Alert> : <StoreReports tenantId={tenantId} kinds={kinds} />}
    </TenantModulePageContainer>
  );
}
