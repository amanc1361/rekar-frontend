import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { TenantManagementPageContainer } from '@/components/layout';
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
      <TenantManagementPageContainer>
        <Alert variant="danger">{tenantResult.message}</Alert>
      </TenantManagementPageContainer>
    );
  }
  if (!tenantResult.data.is_owner) {
    redirect(`/tenants/${tenantId}/roles`);
  }

  return (
    <TenantManagementPageContainer>
      <div className="max-w-2xl space-y-6">
      <nav className="flex items-center gap-1 text-sm text-[var(--text-tertiary)]">
        <Link href="/tenants" className="hover:text-[var(--text-primary)]">شرکت‌ها</Link>
        <ChevronRight size={14} className="rotate-180" />
        <Link href={`/tenants/${tenantId}`} className="hover:text-[var(--text-primary)]">
          {tenantResult.data.tenant.name}
        </Link>
        <ChevronRight size={14} className="rotate-180" />
        <Link href={`/tenants/${tenantId}/roles`} className="hover:text-[var(--text-primary)]">
          نقش‌ها
        </Link>
        <ChevronRight size={14} className="rotate-180" />
        <span className="text-[var(--text-primary)]">جدید</span>
      </nav>

      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">نقش جدید</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          پس از ساخت نقش، می‌توانید دسترسی‌های آن را تعریف کنید
        </p>
      </div>

      <CreateRoleForm tenantId={tenantId} />
      </div>
    </TenantManagementPageContainer>
  );
}
