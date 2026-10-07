import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RouteBreadcrumbs } from '@/components/layout';
import { Alert } from '@/components/ui';
import {
  getRoleAction, listPermissionsAction,
} from '@/features/rbac/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { PermissionMatrix } from '@/features/rbac/components/PermissionMatrix';
import { RoleDetailHeader } from './RoleDetailHeader';
import { loadPermissions } from '@/features/rbac/server/guard';
import { visiblePermissions } from '@/features/rbac/server/visiblePermissions';

export const metadata: Metadata = { title: 'جزئیات نقش' };

type Props = {
  params: Promise<{ tenantId: string; roleId: string }>;
};

export default async function RoleDetailPage({ params }: Props) {
  const { tenantId, roleId } = await params;

  const [tenantResult, roleResult, permsResult, me] = await Promise.all([
    getTenantAction(tenantId),
    getRoleAction(tenantId, roleId),
    listPermissionsAction(tenantId),
    loadPermissions(tenantId),
  ]);

  if (tenantResult.status === 'error') {
    return <Alert variant="danger">{tenantResult.message}</Alert>;
  }
  if (roleResult.status === 'error') {
    if (roleResult.message?.includes('not found')) notFound();
    return <Alert variant="danger">{roleResult.message}</Alert>;
  }
  if (permsResult.status === 'error') {
    return <Alert variant="danger">{permsResult.message}</Alert>;
  }

  const role = roleResult.data;
  const isOwner = tenantResult.data.is_owner;
  const has = (code: string) => isOwner || me.permissions.has(code);
  const canEdit = has('tenant:role:update') && !role.is_system;
  const canManagePerms = has('tenant:permission:manage');
  const shownPermissions = await visiblePermissions(tenantId, permsResult.data);
  const selectedCodes = role.permissions.map((p) => p.code);

  return (
    <div className="space-y-6">
      <RouteBreadcrumbs tenantId={tenantId} />

      <RoleDetailHeader
        tenantId={tenantId}
        role={role}
        canEdit={canEdit}
        canDelete={has('tenant:role:delete') && !role.is_system}
        canClone={has('tenant:role:create')}
      />

      {(canManagePerms || role.is_system) ? (
        <PermissionMatrix
          tenantId={tenantId}
          roleId={role.id}
          isSystemRole={role.is_system || !canManagePerms}
          allPermissions={shownPermissions}
          initialSelectedCodes={selectedCodes}
        />
      ) : (
        <Alert variant="info">
          <p className="text-sm">تغییر دسترسی‌های نقش با مالک شرکت یا دارنده‌ی مجوز مدیریت دسترسی‌هاست.</p>
        </Alert>
      )}
    </div>
  );
}
