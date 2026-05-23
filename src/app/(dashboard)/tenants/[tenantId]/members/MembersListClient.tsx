'use client';

import { useState, useEffect } from 'react';
import { UserCog } from 'lucide-react';
import { Avatar, Badge, Button } from '@/components/ui';
import { formatDate, formatPhone } from '@/lib/utils';
import { AssignRolesDialog } from '@/features/rbac/components/AssignRolesDialog';
import { RoleBadge } from '@/features/rbac/components/RoleBadge';
import { getMemberRolesAction } from '@/features/rbac/actions';
import type { TenantMember, Role } from '@/types/api';

type Props = {
  tenantId: string;
  members: TenantMember[];
  isOwner: boolean;
};

/**
 * MembersListClient — لیست اعضا با امکان مدیریت نقش
 *
 * برای هر عضو، نقش‌های فعلی نمایش داده می‌شوند.
 * اگر کاربر owner باشد، می‌تواند نقش‌ها را تغییر دهد.
 */
export function MembersListClient({ tenantId, members, isOwner }: Props) {
  const [openMemberId, setOpenMemberId] = useState<string | null>(null);
  const [openMemberName, setOpenMemberName] = useState<string>('');
  const [memberRolesMap, setMemberRolesMap] = useState<Record<string, Role[]>>({});

  // load roles for each member (parallel)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = await Promise.all(
        members.map(async (m) => {
          const r = await getMemberRolesAction(tenantId, m.id);
          return [m.id, r.status === 'success' ? r.data.roles : []] as const;
        })
      );
      if (cancelled) return;
      const map: Record<string, Role[]> = {};
      for (const [id, roles] of results) map[id] = roles;
      setMemberRolesMap(map);
    })();
    return () => { cancelled = true; };
  }, [tenantId, members]);

  return (
    <>
      <ul className="divide-y divide-[var(--border-primary)]">
        {members.map((m) => {
          const roles = memberRolesMap[m.id] ?? [];
          return (
            <li key={m.id} className="px-6 py-4 flex items-center gap-4">
              <Avatar name={m.full_name} src={m.avatar_url} size={40} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                  {m.full_name}
                </p>
                <p className="text-xs text-[var(--text-tertiary)] ltr-content tabular-nums">
                  {formatPhone(m.phone)}
                </p>
                {roles.length > 0 && !m.is_owner && (
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    {roles.map((r) => (
                      <RoleBadge key={r.id} role={r} />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {m.is_owner && <Badge variant="info">مالک</Badge>}
                {!m.is_active && <Badge variant="warning">غیرفعال</Badge>}
                <span className="text-xs text-[var(--text-tertiary)] hidden sm:inline">
                  عضو از {formatDate(m.joined_at)}
                </span>
                {isOwner && !m.is_owner && (
                  <Button
                    variant="ghost"
                    size="sm"
                    iconStart={<UserCog size={14} />}
                    onClick={() => {
                      setOpenMemberId(m.id);
                      setOpenMemberName(m.full_name);
                    }}
                  >
                    مدیریت نقش‌ها
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {openMemberId && (
        <AssignRolesDialog
          tenantId={tenantId}
          memberId={openMemberId}
          memberName={openMemberName}
          onClose={() => setOpenMemberId(null)}
        />
      )}
    </>
  );
}
