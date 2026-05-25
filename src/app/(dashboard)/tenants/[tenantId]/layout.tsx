import type { ReactNode } from 'react';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
import { loadPermissions } from '@/features/rbac/server/guard';

type Props = {
  children: ReactNode;
  params: Promise<{ tenantId: string }>;
};

export default async function TenantLayout({ children, params }: Props) {
  const { tenantId } = await params;
  const { permissions, isOwner } = await loadPermissions(tenantId);

  return (
    <PermissionsProvider permissions={[...permissions]} isOwner={isOwner}>
      {children}
    </PermissionsProvider>
  );
}
