import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Grid3x3 } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert, Button } from '@/components/ui';
import { listRolesAction } from '@/features/rbac/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { RolesListClient } from './RolesListClient';
import { Permitted } from '@/features/rbac/components/Permitted';
import { requirePermission } from '@/features/rbac/server/guard';

export const metadata: Metadata = { title: 'نقش‌ها' };

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function RolesPage({ params }: Props) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'tenant:role:read', `/tenants/${tenantId}`);

  const [tenantResult, rolesResult] = await Promise.all([
    getTenantAction(tenantId),
    listRolesAction(tenantId),
  ]);

  if (tenantResult.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{tenantResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const isOwner = tenantResult.data.is_owner;

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">نقش‌ها و دسترسی‌ها</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت نقش‌های شرکت و دسترسی‌های هر نقش
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/permission-matrix`}>
            <Button variant="outline" iconStart={<Grid3x3 size={14} />}>ماتریس دسترسی</Button>
          </Link>
          {isOwner && (
            <Permitted permission="tenant:role:create">
          <Link href={`/tenants/${tenantId}/roles/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>نقش جدید</Button>
            </Link>
        </Permitted>
          )}
        </div>
      </div>

      {rolesResult.status === 'error' ? (
        <Alert variant="danger">{rolesResult.message}</Alert>
      ) : (
        <RolesListClient
          tenantId={tenantId}
          initialRoles={rolesResult.data}
          isOwner={isOwner}
        />
      )}
    </div>
    </TenantModulePageContainer>
  );
}
