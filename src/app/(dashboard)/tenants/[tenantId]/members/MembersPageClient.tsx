'use client';

import { useState, useEffect } from 'react';
import {
  Card, CardContent, CardHeader, CardTitle, Avatar, Badge, Button,
} from '@/components/ui';
import { Shield } from 'lucide-react';
import { formatDate, formatPhone, cn } from '@/lib/utils';
import { AssignRolesDialog } from '@/features/rbac/components/AssignRolesDialog';
import { RoleBadge } from '@/features/rbac/components/RoleBadge';
import { getMemberRolesAction } from '@/features/rbac/actions';
import type { Role } from '@/types/api';

type Member = {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string;
  avatar_url: string | null;
  is_owner: boolean;
  is_active: boolean;
  joined_at: string;
};

type Props = {
  tenantId: string;
  members: Member[];
  isOwner: boolean;
};

/**
 * MembersPageClient — لیست اعضای شرکت + دکمه مدیریت نقش
 *
 * برای هر عضو، نقش‌های فعلی به‌صورت inline نمایش داده می‌شود (lazy load).
 * مالک شرکت می‌تواند نقش‌های هر عضو را تغییر دهد.
 */
export function MembersPageClient({ tenantId, members, isOwner }: Props) {
  // memberId → roles map (lazy loaded)
  const [memberRoles, setMemberRoles] = useState<Record<string, Role[]>>({});
  const [activeMember, setActiveMember] = useState<Member | null>(null);

  // Bulk-load roles for all members on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // load roles for each member in parallel
      const promises = members.map(async (m) => {
        const result = await getMemberRolesAction(tenantId, m.id);
        if (result.status === 'success') {
          return { id: m.id, roles: result.data.roles };
        }
        return { id: m.id, roles: [] as Role[] };
      });
      const results = await Promise.all(promises);
      if (cancelled) return;
      const map: Record<string, Role[]> = {};
      for (const r of results) map[r.id] = r.roles;
      setMemberRoles(map);
    })();
    return () => {
      cancelled = true;
    };
  }, [tenantId, members]);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{`${members.length} عضو`}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y divide-[var(--border-primary)]">
            {members.map((m) => {
              const roles = memberRoles[m.id] ?? [];
              return (
                <li key={m.id} className="px-6 py-4">
                  <div className="flex items-center gap-4">
                    <Avatar name={m.full_name} src={m.avatar_url} size={40} />

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {m.full_name}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)] ltr-content tabular-nums">
                        {formatPhone(m.phone)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {m.is_owner && <Badge variant="info">مالک</Badge>}
                      {!m.is_active && <Badge variant="warning">غیرفعال</Badge>}
                      <span className="text-xs text-[var(--text-tertiary)] hidden sm:inline">
                        عضو از {formatDate(m.joined_at)}
                      </span>
                      {isOwner && !m.is_owner && (
                        <Button
                          variant="outline"
                          size="sm"
                          iconStart={<Shield size={12} />}
                          onClick={() => setActiveMember(m)}
                        >
                          نقش‌ها
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Inline role badges */}
                  {roles.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 ps-14">
                      {roles.map((r) => (
                        <RoleBadge key={r.id} role={r} />
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {activeMember && (
        <AssignRolesDialog
          tenantId={tenantId}
          memberId={activeMember.id}
          memberName={activeMember.full_name}
          onClose={() => setActiveMember(null)}
        />
      )}
    </>
  );
}
