'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, Save, UserCheck } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { RoleBadge } from './RoleBadge';
import {
  getMemberRolesAction, assignRolesToMemberAction, listRolesAction,
} from '../actions';
import { getRoleDisplayName } from '../helpers';
import type { Role } from '@/types/api';

type Props = {
  tenantId: string;
  memberId: string;
  memberName: string;
  onClose: () => void;
};

/**
 * AssignRolesDialog — modal انتخاب نقش‌های یک عضو
 *
 * lifecycle:
 *   1. روی open: نقش‌های فعلی عضو + لیست همه نقش‌ها load می‌شوند
 *   2. کاربر چک‌باکس ها را تغییر می‌دهد
 *   3. ذخیره: putAssignRoles
 */
export function AssignRolesDialog({
  tenantId, memberId, memberName, onClose,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [allRoles, setAllRoles] = useState<Role[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [rolesResult, memberRolesResult] = await Promise.all([
        listRolesAction(tenantId),
        getMemberRolesAction(tenantId, memberId),
      ]);
      if (cancelled) return;
      if (rolesResult.status === 'error') {
        setError(rolesResult.message ?? 'خطا در بارگذاری نقش‌ها');
        setLoading(false);
        return;
      }
      setAllRoles(rolesResult.data);
      if (memberRolesResult.status === 'success') {
        setSelected(new Set(memberRolesResult.data.roles.map((r) => r.id)));
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [tenantId, memberId]);

  const toggleRole = (roleId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(roleId)) next.delete(roleId);
      else next.add(roleId);
      return next;
    });
  };

  const handleSave = () => {
    setError(null);
    startTransition(async () => {
      const result = await assignRolesToMemberAction(
        tenantId,
        memberId,
        Array.from(selected)
      );
      if (result.status === 'success') {
        router.refresh();
        onClose();
      } else {
        setError(result.message ?? 'خطا در ذخیره');
      }
    });
  };

  // sort: system roles first
  const sortedRoles = [...allRoles].sort((a, b) => {
    if (a.is_system && !b.is_system) return -1;
    if (!a.is_system && b.is_system) return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-[var(--bg-elevated)] rounded-lg shadow-xl border border-[var(--border-primary)] w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <UserCheck size={18} />
            نقش‌های {memberName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <p className="text-center text-sm text-[var(--text-tertiary)] py-8">
              در حال بارگذاری...
            </p>
          ) : error ? (
            <Alert variant="danger">{error}</Alert>
          ) : sortedRoles.length === 0 ? (
            <p className="text-center text-sm text-[var(--text-tertiary)] py-8">
              نقشی تعریف نشده است
            </p>
          ) : (
            <ul className="space-y-1">
              {sortedRoles.map((role) => (
                <li key={role.id}>
                  <label
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors',
                      'hover:bg-[var(--interactive-hover)]'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(role.id)}
                      onChange={() => toggleRole(role.id)}
                      className="w-4 h-4 accent-[var(--color-brand-500)]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-[var(--text-primary)]">
                          {getRoleDisplayName(role)}
                        </span>
                        {role.is_system && <RoleBadge role={role} />}
                      </div>
                      {role.description && (
                        <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                          {role.description}
                        </p>
                      )}
                    </div>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t border-[var(--border-primary)]">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            انصراف
          </Button>
          <Button
            type="button"
            variant="primary"
            iconStart={<Save size={14} />}
            onClick={handleSave}
            loading={pending}
            disabled={loading}
          >
            ذخیره
          </Button>
        </div>
      </div>
    </div>
  );
}
