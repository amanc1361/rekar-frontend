import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { LinkTabs } from '@/features/treasury/core/Tabs';
import { VouchersList } from '@/features/treasury/vouchers/VouchersList';

export const metadata = { title: 'مدیریت قبض‌ها' };

export default async function VouchersPage({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { tenantId } = await params;
  const { tab } = await searchParams;
  await requirePermission(tenantId, 'treasury:read');
  const ctx = await loadPermissions(tenantId);
  const kind = tab === 'payment' ? 'payment' : 'receipt';
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">مدیریت قبض‌ها</h1>
      <div className="mb-4">
        <LinkTabs base={`/tenants/${tenantId}/treasury/vouchers`} active={kind} tabs={[{ key: 'receipt', label: 'قبض‌های دریافت' }, { key: 'payment', label: 'قبض‌های پرداخت' }]} />
      </div>
      <VouchersList key={kind} tenantId={tenantId} kind={kind} canCreate={hasPermission(ctx, `treasury:${kind}:create`)} />
    </TenantModulePageContainer>
  );
}
