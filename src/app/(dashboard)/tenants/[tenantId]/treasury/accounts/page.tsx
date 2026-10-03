import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasPermission, loadPermissions, requirePermission } from '@/features/rbac/server/guard';
import { AccountsManager } from '@/features/treasury/accounts/AccountsManager';
import { LinkTabs } from '@/features/treasury/core/Tabs';
import type { AccountKind } from '@/features/treasury/core/types';

export const metadata = { title: 'حساب‌های نقدی' };

const TABS = [{ key: 'all', label: 'همه' }, { key: 'bank', label: 'حساب‌های بانکی' }, { key: 'cash', label: 'صندوق‌ها' }, { key: 'petty', label: 'تنخواه‌ها' }];

export default async function AccountsPage({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { tenantId } = await params;
  const { tab } = await searchParams;
  await requirePermission(tenantId, 'treasury:read');
  const ctx = await loadPermissions(tenantId);
  const active = TABS.some((t) => t.key === tab) ? tab! : 'all';
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">حساب‌های نقدی</h1>
      <div className="mb-4"><LinkTabs base={`/tenants/${tenantId}/treasury/accounts`} active={active} tabs={TABS} /></div>
      <AccountsManager key={active} tenantId={tenantId} kind={active as AccountKind | 'all'} canManage={hasPermission(ctx, 'treasury:account:manage')} />
    </TenantModulePageContainer>
  );
}
