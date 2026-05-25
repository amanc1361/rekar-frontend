import type { Metadata } from 'next';
import { listMembersAction, getTenantAction } from '@/features/tenant/actions';
import { RouteBreadcrumbs, TenantManagementPageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { MembersHeader } from './MembersHeader';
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
      <RouteBreadcrumbs tenantId={tenantId} />

      <MembersHeader tenantId={tenantId} isOwner={tenantResult.data.is_owner} />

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
