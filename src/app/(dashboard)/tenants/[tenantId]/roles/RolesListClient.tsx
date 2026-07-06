'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Trash2, Lock, ChevronLeft, Shield, Users as UsersIcon, ListChecks,
} from 'lucide-react';
import {
  Alert, Card, CardContent, Badge,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  deleteRoleAction, getRoleAction,
} from '@/features/rbac/actions';
import { getRoleDisplayName } from '@/features/rbac/helpers';
import type { Role } from '@/types/api';

type Props = {
  tenantId: string;
  initialRoles: Role[];
  isOwner: boolean;
};

type RoleStats = { permCount: number };

export function RolesListClient({ tenantId, initialRoles, isOwner }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, RoleStats>>({});

  const sortedRoles = [...initialRoles].sort((a, b) => {
    if (a.is_system && !b.is_system) return -1;
    if (!a.is_system && b.is_system) return 1;
    return a.name.localeCompare(b.name);
  });

  // Fetch permission counts per role
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results = await Promise.all(
        initialRoles.map(async (r) => {
          const res = await getRoleAction(tenantId, r.id);
          if (res.status === 'success') {
            return [r.id, { permCount: res.data.permissions?.length ?? 0 }] as const;
          }
          return [r.id, { permCount: 0 }] as const;
        })
      );
      if (cancelled) return;
      const map: Record<string, RoleStats> = {};
      for (const [id, s] of results) map[id] = s;
      setStats(map);
    })();
    return () => { cancelled = true; };
  }, [tenantId, initialRoles]);

  const handleDelete = async (roleId: string) => {
    if (!await confirmAction('این نقش حذف خواهد شد. مطمئنید؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteRoleAction(tenantId, roleId);
      if (result.status === 'success') {
        router.refresh();
      } else {
        setError(result.message ?? 'خطا در حذف نقش');
      }
    });
  };

  if (sortedRoles.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <Shield size={32} className="mx-auto text-[var(--text-tertiary)] mb-3" />
          <p className="text-sm text-[var(--text-secondary)]">هنوز نقشی تعریف نشده است</p>
        </CardContent>
      </Card>
    );
  }

  const systemRoles = sortedRoles.filter((r) => r.is_system);
  const customRoles = sortedRoles.filter((r) => !r.is_system);

  return (
    <div className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}

      {/* System roles */}
      {systemRoles.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Lock size={12} className="text-[var(--text-tertiary)]" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              نقش‌های سیستمی
            </h2>
            <span className="text-xs text-[var(--text-tertiary)]">({systemRoles.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {systemRoles.map((role) => (
              <RoleCard
                key={role.id}
                tenantId={tenantId}
                role={role}
                stats={stats[role.id]}
                isOwner={isOwner}
                pending={pending}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </section>
      )}

      {/* Custom roles */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Shield size={12} className="text-[var(--text-tertiary)]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
            نقش‌های سفارشی
          </h2>
          <span className="text-xs text-[var(--text-tertiary)]">({customRoles.length})</span>
        </div>
        {customRoles.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-10 text-center text-sm text-[var(--text-tertiary)]">
              نقش سفارشی تعریف نشده. می‌توانید نقش جدید با دسترسی‌های دلخواه بسازید.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customRoles.map((role) => (
              <RoleCard
                key={role.id}
                tenantId={tenantId}
                role={role}
                stats={stats[role.id]}
                isOwner={isOwner}
                pending={pending}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function RoleCard({
  tenantId, role, stats, isOwner, pending, onDelete,
}: {
  tenantId: string;
  role: Role;
  stats?: RoleStats;
  isOwner: boolean;
  pending: boolean;
  onDelete: (id: string) => void;
}) {
  return (
    <Link href={`/tenants/${tenantId}/roles/${role.id}`} className="group">
      <Card className="hover:border-[var(--color-brand-300)] hover:shadow-md transition-all cursor-pointer h-full">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-base font-semibold text-[var(--text-primary)] truncate tracking-tight">
                  {getRoleDisplayName(role)}
                </h3>
                {role.is_system && (
                  <Lock size={11} className="text-[var(--text-tertiary)] shrink-0" />
                )}
              </div>
              {role.description && (
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                  {role.description}
                </p>
              )}
            </div>
            {role.is_system ? (
              <Badge variant="brand" size="sm">سیستمی</Badge>
            ) : (
              <Badge variant="default" size="sm">سفارشی</Badge>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[var(--border-primary)]">
            <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
              <span className="flex items-center gap-1">
                <ListChecks size={11} />
                {stats?.permCount ?? '...'} دسترسی
              </span>
            </div>
            <div className="flex items-center gap-1">
              {isOwner && !role.is_system && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onDelete(role.id);
                  }}
                  disabled={pending}
                  className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] transition-colors"
                  aria-label="حذف"
                >
                  <Trash2 size={13} />
                </button>
              )}
              <ChevronLeft size={14} className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
