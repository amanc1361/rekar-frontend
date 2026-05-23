'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Trash2, Lock, ChevronLeft, Shield } from 'lucide-react';
import {
  Alert, Card, CardContent, CardTitle,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { RoleBadge } from '@/features/rbac/components/RoleBadge';
import {
  deleteRoleAction,
} from '@/features/rbac/actions';
import { getRoleDisplayName } from '@/features/rbac/helpers';
import type { Role } from '@/types/api';

type Props = {
  tenantId: string;
  initialRoles: Role[];
  isOwner: boolean;
};

export function RolesListClient({ tenantId, initialRoles, isOwner }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // ترتیب: نقش‌های سیستمی اول، سپس custom
  const sortedRoles = [...initialRoles].sort((a, b) => {
    if (a.is_system && !b.is_system) return -1;
    if (!a.is_system && b.is_system) return 1;
    return a.name.localeCompare(b.name);
  });

  const handleDelete = (roleId: string) => {
    if (!confirm('این نقش حذف خواهد شد. مطمئنید؟')) return;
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
      <div className="text-center py-16 rounded-lg border border-dashed border-[var(--border-primary)]">
        <Shield size={28} className="mx-auto text-[var(--text-tertiary)]" />
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          هنوز نقشی تعریف نشده است
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sortedRoles.map((role) => (
          <Link
            key={role.id}
            href={`/tenants/${tenantId}/roles/${role.id}`}
            className="block"
          >
            <Card className="hover:border-[var(--border-secondary)] transition-colors">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <CardTitle className="truncate">
                      {getRoleDisplayName(role)}
                    </CardTitle>
                    {role.is_system && (
                      <Lock size={12} className="text-[var(--text-tertiary)] shrink-0" />
                    )}
                  </div>
                  <RoleBadge role={role} />
                </div>

                {role.description && (
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                    {role.description}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-primary)]">
                  <span className="text-xs text-[var(--text-tertiary)]">
                    {role.is_system ? 'نقش سیستمی' : 'نقش سفارشی'}
                  </span>
                  <div className="flex items-center gap-1">
                    {isOwner && !role.is_system && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDelete(role.id);
                        }}
                        disabled={pending}
                        className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                        aria-label="حذف"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                    <ChevronLeft size={14} className="text-[var(--text-tertiary)]" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
