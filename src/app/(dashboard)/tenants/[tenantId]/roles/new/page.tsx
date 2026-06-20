import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getTenantAction } from '@/features/tenant/actions';
import { CreateRoleForm } from './CreateRoleForm';

export const metadata: Metadata = { title: 'نقش جدید' };

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function NewRolePage({ params }: Props) {
  const { tenantId } = await params;
  const tenantResult = await getTenantAction(tenantId);

  if (tenantResult.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{tenantResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }
  if (!tenantResult.data.is_owner) {
    redirect(`/tenants/${tenantId}/roles`);
  }

  return (
    <TenantModulePageContainer>
    <div className="max-w-2xl space-y-6">
      <RouteBreadcrumbs tenantId={tenantId} />

      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">نقش جدید</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          پس از ساخت نقش، می‌توانید دسترسی‌های آن را تعریف کنید
        </p>
      </div>

      <CreateRoleForm tenantId={tenantId} />
    </div>
    </TenantModulePageContainer>
  );
}
