import { loadPermissions } from '@/features/rbac/server/guard';
import type { Metadata } from 'next';
import {
  listMembersAction, getTenantAction, getSeatsAction, listInvitationsAction,
} from '@/features/tenant/actions';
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
  const [tenantResult, perms, membersResult, seatsResult, invitationsResult] = await Promise.all([
    getTenantAction(tenantId),
    loadPermissions(tenantId),
    listMembersAction(tenantId),
    getSeatsAction(tenantId),
    listInvitationsAction(tenantId),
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

      <MembersHeader
        tenantId={tenantId}
        isOwner={perms.isOwner || perms.permissions.has('tenant:member:invite')}
        seats={seatsResult.status === 'success' ? seatsResult.data : null}
      />

      {membersResult.status === 'error' && (
        <Alert variant="danger">{membersResult.message}</Alert>
      )}

      {membersResult.status === 'success' && (
        <MembersPageClient
          tenantId={tenantId}
          members={membersResult.data}
          isOwner={perms.isOwner || perms.permissions.has('tenant:member:invite')}
          canManageCompanies={perms.isOwner}
          canAssign={perms.isOwner || perms.permissions.has('tenant:role:assign')}
          invitations={invitationsResult.status === 'success' ? invitationsResult.data : []}
        />
      )}
      </div>
    </TenantManagementPageContainer>
  );
}
