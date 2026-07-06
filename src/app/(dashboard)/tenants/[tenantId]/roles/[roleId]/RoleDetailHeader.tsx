'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Edit, Lock, Save, X, Trash2 } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { updateRoleAction, deleteRoleAction } from '@/features/rbac/actions';
import { RoleBadge } from '@/features/rbac/components/RoleBadge';
import type { RoleDetail } from '@/types/api';

type Props = {
  tenantId: string;
  role: RoleDetail;
  canEdit: boolean;
};

/**
 * RoleDetailHeader — نمایش/ویرایش نام و توضیحات نقش
 *
 * نقش‌های سیستمی: فقط نمایش
 * نقش‌های سفارشی: قابل ویرایش (نام + توضیحات) + حذف
 */
export function RoleDetailHeader({ tenantId, role, canEdit }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description ?? '');

  const handleSave = () => {
    setError(null);
    if (!name.trim()) {
      setError('نام نقش الزامی است');
      return;
    }
    startTransition(async () => {
      const result = await updateRoleAction(tenantId, role.id, {
        name: name.trim(),
        description: description.trim() || undefined,
      });
      if (result.status === 'success') {
        setEditing(false);
        router.refresh();
      } else {
        setError(result.message ?? 'خطا در ذخیره');
      }
    });
  };

  const handleDelete = async () => {
    if (!await confirmAction(`نقش "${role.name}" به‌طور کامل حذف خواهد شد. تمام کاربرانی که این نقش را دارند دسترسی‌های مربوطه را از دست می‌دهند. مطمئن هستید؟`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteRoleAction(tenantId, role.id);
      if (result.status === 'success') {
        router.push(`/tenants/${tenantId}/roles`);
      } else {
        setError(result.message ?? 'خطا در حذف');
      }
    });
  };

  if (editing) {
    return (
      <div className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FormField label="نام نقش" required htmlFor="rname">
            <Input id="rname" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="توضیحات" htmlFor="rdesc">
            <Input id="rdesc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
        </div>

        <div className="flex gap-2">
          <Button variant="primary" size="sm" iconStart={<Save size={14} />} onClick={handleSave} loading={pending}>
            ذخیره
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconStart={<X size={14} />}
            onClick={() => { setEditing(false); setName(role.name); setDescription(role.description ?? ''); setError(null); }}
            disabled={pending}
          >
            انصراف
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">{role.name}</h1>
            <RoleBadge role={role} />
            {role.is_system && (
              <span className="inline-flex items-center text-xs text-[var(--text-tertiary)]">
                <Lock size={12} className="me-1" />
                سیستمی
              </span>
            )}
          </div>
          {role.description && (
            <p className="text-sm text-[var(--text-secondary)] mt-2">{role.description}</p>
          )}
        </div>

        {canEdit && (
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" iconStart={<Edit size={14} />} onClick={() => setEditing(true)}>
              ویرایش
            </Button>
            <Button variant="ghost" size="sm" iconStart={<Trash2 size={14} />} onClick={handleDelete} disabled={pending}>
              حذف
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
