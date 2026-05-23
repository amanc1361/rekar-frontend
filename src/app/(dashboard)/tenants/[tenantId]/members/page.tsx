import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { listMembersAction, getTenantAction } from '@/features/tenant/actions';
import { TenantManagementPageContainer } from '@/components/layout';
import { Alert, Button } from '@/components/ui';
import { MembersPageClient } from './MembersPageClient';

export const metadata: Metadata = { title: 'اعضا' };

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function MembersPage({ params }: Props) {
  const { tenantId } = await params;
  const [tenantResult, membersResult] = await Promise.all([
    getTenantAction(tenantId),
    listMembersAction(tenantId),
  ]);

  if (tenantResult.status === 'error') {
    return (
      <TenantManagementPageContainer>
        <Alert variant="danger">{tenantResult.message}</Alert>
      </TenantManagementPageContainer>
    );
  }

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
        <span className="text-[var(--text-primary)]">اعضا</span>
      </nav>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">اعضای شرکت</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت کاربران و دسترسی‌های آن‌ها
          </p>
        </div>
        {tenantResult.data.is_owner && (
          <Button variant="primary" disabled>دعوت کاربر</Button>
        )}
      </div>

      {membersResult.status === 'error' && (
        <Alert variant="danger">{membersResult.message}</Alert>
      )}

      {membersResult.status === 'success' && (
        <MembersPageClient
          tenantId={tenantId}
          members={membersResult.data}
          isOwner={tenantResult.data.is_owner}
        />
      )}
      </div>
    </TenantManagementPageContainer>
  );
}
