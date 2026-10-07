import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getPermissionMatrixAction,
} from '@/features/rbac/actions';
import { listPermissionsAction } from '@/features/rbac/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { PermissionMatrixView } from './PermissionMatrixView';
import { loadPermissions } from '@/features/rbac/server/guard';
import { currentUserId } from '@/features/rbac/server/currentUser';
import { visiblePermissions } from '@/features/rbac/server/visiblePermissions';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'ماتریس دسترسی‌ها' };

export default async function PermissionMatrixPage({ params }: Props) {
  const { tenantId } = await params;

  const [tenantResult, matrixResult, permsResult, perms, me] = await Promise.all([
    getTenantAction(tenantId),
    getPermissionMatrixAction(tenantId),
    listPermissionsAction(),
    loadPermissions(tenantId),
    currentUserId(),
  ]);

  if (tenantResult.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{tenantResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
    <div className="max-w-[1400px] mx-auto">
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">ماتریس دسترسی‌ها</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          دسترسی هر عضو در هر ماژول؛ دسترسی‌های یک ماژول را یک‌جا بدهید یا بگیرید
        </p>
      </div>

      {matrixResult.status === 'error' ? (
        <Alert variant="danger">{matrixResult.message}</Alert>
      ) : permsResult.status === 'error' ? (
        <Alert variant="danger">{permsResult.message}</Alert>
      ) : (
        <PermissionMatrixView
          tenantId={tenantId}
          matrix={matrixResult.data}
          permissions={await visiblePermissions(tenantId, permsResult.data)}
          canManage={perms.isOwner || perms.permissions.has('tenant:permission:manage')}
          meId={me}
        />
      )}
    </div>
    </TenantModulePageContainer>
  );
}
