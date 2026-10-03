import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { ChequesList } from '@/features/treasury/cheques/ChequesList';
import { LinkTabs } from '@/features/treasury/core/Tabs';

export const metadata = { title: 'مدیریت چک‌ها' };

export default async function ChequesPage({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { tenantId } = await params;
  const { tab } = await searchParams;
  await requirePermission(tenantId, 'treasury:read');
  const ctx = await loadPermissions(tenantId);
  const direction = tab === 'issued' ? 'issued' : 'received';
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">مدیریت چک‌ها</h1>
      <div className="mb-4"><LinkTabs base={`/tenants/${tenantId}/treasury/cheques`} active={direction} tabs={[{ key: 'received', label: 'چک‌های دریافتی' }, { key: 'issued', label: 'چک‌های صادره' }]} /></div>
      <ChequesList key={direction} tenantId={tenantId} direction={direction} canMessage={hasPermission(ctx, 'treasury:message:send')} />
    </TenantModulePageContainer>
  );
}
