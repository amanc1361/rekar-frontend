'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Edit, Lock, Save, X, Trash2 } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { updateRoleAction, deleteRoleAction } from '@/features/rbac/actions';
import { cloneRoleAction } from '@/features/rbac/actions/roles';
import { getRoleDisplayName } from '@/features/rbac/helpers';
import { RoleBadge } from '@/features/rbac/components/RoleBadge';
import type { RoleDetail } from '@/types/api';

type Props = {
  tenantId: string;
  role: RoleDetail;
  canEdit: boolean;
  canDelete?: boolean;
  canClone?: boolean;
};

/**
 * RoleDetailHeader — نمایش/ویرایش نام و توضیحات نقش
 *
 * نقش‌های سیستمی: فقط نمایش
 * نقش‌های سفارشی: قابل ویرایش (نام + توضیحات) + حذف
 */
export function RoleDetailHeader({ tenantId, role, canEdit, canDelete = canEdit, canClone = false }: Props) {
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

        {(canEdit || canDelete || canClone) && (
          <div className="flex items-center gap-2 shrink-0">
            {canClone && <CloneRoleButton tenantId={tenantId} role={role} />}
            {canEdit && (
              <Button variant="outline" size="sm" iconStart={<Edit size={14} />} onClick={() => setEditing(true)}>
                ویرایش
              </Button>
            )}
            {canDelete && (
              <Button variant="ghost" size="sm" iconStart={<Trash2 size={14} />} onClick={handleDelete} disabled={pending}>
                حذف
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** کپی نقش: نقش سفارشی تازه‌ی همین شرکت با همان مجوزها (برای سفارشی‌سازی نقش‌های سیستمی) */
function CloneRoleButton({ tenantId, role }: { tenantId: string; role: RoleDetail }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(`${getRoleDisplayName(role)} (کپی)`);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const save = () => {
    setError(null);
    start(async () => {
      const r = await cloneRoleAction(tenantId, role.id, name);
      if (r.status === 'error') return setError(r.message ?? 'خطا');
      router.push(`/tenants/${tenantId}/roles/${r.data.id}`);
    });
  };
  if (!open) {
    return <Button variant="outline" size="sm" iconStart={<Copy size={14} />} onClick={() => setOpen(true)}>کپی نقش</Button>;
  }
  return (
    <div className="flex items-start gap-2">
      <div className="space-y-1">
        <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="نام نقش تازه" autoFocus className="w-56" />
        {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
      </div>
      <Button size="sm" onClick={save} loading={pending} disabled={!name.trim()}>ساخت نقش</Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>انصراف</Button>
    </div>
  );
}
