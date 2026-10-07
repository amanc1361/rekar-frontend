import { loadPermissions } from '@/features/rbac/server/guard';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import {
  getTenantAction, listMembersAction,
} from '@/features/tenant/actions';
import {
  getMemberRolesAction,
  getMemberPermissionsAction,
  getMemberEffectivePermissionsAction,
  listRolesAction,
  listPermissionsAction,
} from '@/features/rbac/actions';
import { Alert } from '@/components/ui';
import { MemberDetailClient } from './MemberDetailClient';

type Props = {
  params: Promise<{ tenantId: string; memberId: string }>;
};

export const metadata = { title: 'جزئیات عضو' };

export default async function MemberDetailPage({ params }: Props) {
  const { tenantId, memberId } = await params;

  const perms = await loadPermissions(tenantId);
  const [tenantResult, membersResult, rolesResult, permsResult, memberRolesResult, overridesResult, effectiveResult] = await Promise.all([
    getTenantAction(tenantId),
    listMembersAction(tenantId),
    listRolesAction(tenantId),
    listPermissionsAction(),
    getMemberRolesAction(tenantId, memberId),
    getMemberPermissionsAction(tenantId, memberId),
    getMemberEffectivePermissionsAction(tenantId, memberId),
  ]);

  if (tenantResult.status === 'error') {
    return <Alert variant="danger">{tenantResult.message}</Alert>;
  }
  if (membersResult.status === 'error') {
    return <Alert variant="danger">{membersResult.message}</Alert>;
  }

  const member = membersResult.data.find((m) => m.id === memberId);
  if (!member) notFound();

  return (
    <div className="max-w-6xl mx-auto py-6 px-4">
      <nav className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] mb-4">
        <Link href={`/tenants/${tenantId}`} className="hover:text-[var(--text-primary)]">
          {tenantResult.data.tenant.name}
        </Link>
        <ChevronRight size={12} className="rotate-180" />
        <Link href={`/tenants/${tenantId}/members`} className="hover:text-[var(--text-primary)]">اعضا</Link>
        <ChevronRight size={12} className="rotate-180" />
        <span className="text-[var(--text-secondary)]">{member.full_name}</span>
      </nav>

      <MemberDetailClient
        tenantId={tenantId}
        memberId={memberId}
        member={member}
        isOwnerOfTenant={perms.isOwner || perms.permissions.has('tenant:role:assign') || perms.permissions.has('tenant:permission:manage')}
        roles={rolesResult.status === 'success' ? rolesResult.data : []}
        memberRoleIds={memberRolesResult.status === 'success' ? memberRolesResult.data.roles.map((r) => r.id) : []}
        permissions={permsResult.status === 'success' ? permsResult.data : []}
        overrides={overridesResult.status === 'success' ? overridesResult.data : []}
        effectivePermissions={effectiveResult.status === 'success' ? effectiveResult.data.permissions : []}
      />
    </div>
  );
}
