import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { TenantManagementPageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { F2ShortcutLinkButton } from '@/components/keyboard/F2ShortcutLinkButton';
import { listRolesAction } from '@/features/rbac/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { RolesListClient } from './RolesListClient';

export const metadata: Metadata = { title: 'نقش‌ها' };

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function RolesPage({ params }: Props) {
  const { tenantId } = await params;

  const [tenantResult, rolesResult] = await Promise.all([
    getTenantAction(tenantId),
    listRolesAction(tenantId),
  ]);

  if (tenantResult.status === 'error') {
    return (
      <TenantManagementPageContainer>
        <Alert variant="danger">{tenantResult.message}</Alert>
      </TenantManagementPageContainer>
    );
  }

  const isOwner = tenantResult.data.is_owner;

  return (
    <TenantManagementPageContainer>
      <div className="space-y-6">
      <nav className="flex items-center gap-1 text-sm text-[var(--text-tertiary)]">
        <Link href="/tenants" className="hover:text-[var(--text-primary)]">شرکت‌ها</Link>
        <ChevronRight size={14} className="rotate-180" />
        <Link href={`/tenants/${tenantId}`} className="hover:text-[var(--text-primary)]">
          {tenantResult.data.tenant.name}
        </Link>
        <ChevronRight size={14} className="rotate-180" />
        <span className="text-[var(--text-primary)]">نقش‌ها</span>
      </nav>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">نقش‌ها و دسترسی‌ها</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت نقش‌های شرکت و دسترسی‌های هر نقش
          </p>
        </div>
        {isOwner && (
          <F2ShortcutLinkButton href={`/tenants/${tenantId}/roles/new`}>
            نقش جدید
          </F2ShortcutLinkButton>
        )}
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
    </TenantManagementPageContainer>
  );
}
