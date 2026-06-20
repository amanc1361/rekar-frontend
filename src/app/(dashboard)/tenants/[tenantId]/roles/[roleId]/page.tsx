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

export const metadata: Metadata = { title: 'جزئیات نقش' };

type Props = {
  params: Promise<{ tenantId: string; roleId: string }>;
};

export default async function RoleDetailPage({ params }: Props) {
  const { tenantId, roleId } = await params;

  const [tenantResult, roleResult, permsResult] = await Promise.all([
    getTenantAction(tenantId),
    getRoleAction(tenantId, roleId),
    listPermissionsAction(tenantId),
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
  const canEdit = isOwner && !role.is_system;
  const selectedCodes = role.permissions.map((p) => p.code);

  return (
    <div className="space-y-6">
      <RouteBreadcrumbs tenantId={tenantId} />

      <RoleDetailHeader
        tenantId={tenantId}
        role={role}
        canEdit={canEdit}
      />

      {(isOwner || role.is_system) ? (
        <PermissionMatrix
          tenantId={tenantId}
          roleId={role.id}
          isSystemRole={role.is_system || !isOwner}
          allPermissions={permsResult.data}
          initialSelectedCodes={selectedCodes}
        />
      ) : (
        <Alert variant="info">
          <p className="text-sm">فقط مالک شرکت می‌تواند دسترسی‌های نقش‌ها را تغییر دهد.</p>
        </Alert>
      )}
    </div>
  );
}
