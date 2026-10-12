import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listRegistersAction } from '@/features/pos/actions';
import { PosApp } from '@/features/pos/PosApp';
import { loadPermissions } from '@/features/rbac/server/guard';
import { getTenantAction } from '@/features/tenant/actions/tenant';
import { getCurrentUser } from '@/lib/auth/session';

export const metadata = { title: 'صندوق فروش' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [regs, tenant, perms, user] = await Promise.all([listRegistersAction(tenantId), getTenantAction(tenantId), loadPermissions(tenantId), getCurrentUser()]);
  return (
    <TenantModulePageContainer wide>
      <RouteBreadcrumbs tenantId={tenantId} />
      {regs.status === 'error' ? <Alert variant="danger">{regs.message}</Alert> : (
        <PosApp tenantId={tenantId} registers={regs.data} company={tenant.status === 'success' ? tenant.data.tenant : null}
          userName={user?.full_name ?? ''} canManage={perms.isOwner || perms.permissions.has('store:pos:manage')} />
      )}
    </TenantModulePageContainer>
  );
}
