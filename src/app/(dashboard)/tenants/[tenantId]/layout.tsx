import type { ReactNode } from 'react';
import { SubscriptionBanner } from '@/components/layout/SubscriptionBanner';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { loadPermissions } from '@/features/rbac/server/guard';
import { TenantShellSync } from '@/components/layout/TenantShellContext';
import { listFiscalYearsAction, getActiveFiscalYearAction } from '@/features/accounting/actions';

type Props = {
  children: ReactNode;
  params: Promise<{ tenantId: string }>;
};

export default async function TenantLayout({ children, params }: Props) {
  const { tenantId } = await params;
  const { permissions, isOwner, tenantDetails } = await loadPermissions(tenantId);

  // دوره مالی جاری (انتخاب کاربر یا فعال بک‌اند) + لیست همه — برای سوییچر سراسری در سایدبار
  const [allResult, activeResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
  ]);
  const allFiscalYears = allResult.status === 'success' ? allResult.data : [];
  const selectedFiscalYear = activeResult.status === 'success' ? activeResult.data : null;

  return (
    <PermissionsProvider permissions={[...permissions]} isOwner={isOwner}>
      {tenantDetails && (
        <TenantShellSync
          tenant={{
            id: tenantDetails.tenant.id,
            name: tenantDetails.tenant.name,
            legalName: tenantDetails.tenant.legal_name,
            logoUrl: tenantDetails.tenant.logo_url,
            activeFiscalYearName: selectedFiscalYear?.name ?? tenantDetails.active_fiscal_year?.name ?? null,
            fiscalYears: allFiscalYears.map((fy) => ({
              id: fy.id,
              name: fy.name,
              status: fy.status,
              start_date: fy.start_date,
              end_date: fy.end_date,
            })),
            selectedFiscalYearId: selectedFiscalYear?.id ?? null,
          }}
        />
      )}
      <SubscriptionBanner tenantId={tenantId} />
      {children}
    </PermissionsProvider>
  );
}
