import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { requirePermission } from '@/features/rbac/server/guard';
import { TreasuryDashboard } from '@/features/treasury/dashboard/TreasuryDashboard';

export const metadata = { title: 'داشبورد خزانه‌داری' };

export default async function TreasuryDashboardPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'treasury:read');
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">داشبورد خزانه‌داری</h1>
      <TreasuryDashboard tenantId={tenantId} />
    </TenantModulePageContainer>
  );
}
