import type { ReactNode } from 'react';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { loadPermissions } from '@/features/rbac/server/guard';
import { TenantShellSync } from '@/components/layout/TenantShellContext';

type Props = {
  children: ReactNode;
  params: Promise<{ tenantId: string }>;
};

export default async function TenantLayout({ children, params }: Props) {
  const { tenantId } = await params;
  const { permissions, isOwner, tenantDetails } = await loadPermissions(tenantId);

  return (
    <PermissionsProvider permissions={[...permissions]} isOwner={isOwner}>
      {tenantDetails && (
        <TenantShellSync
          tenant={{
            id: tenantDetails.tenant.id,
            name: tenantDetails.tenant.name,
            legalName: tenantDetails.tenant.legal_name,
            logoUrl: tenantDetails.tenant.logo_url,
            activeFiscalYearName: tenantDetails.active_fiscal_year?.name ?? null,
          }}
        />
      )}
      {children}
    </PermissionsProvider>
  );
}
