'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, Edit, Trash2, Star, Save, X, Warehouse as WarehouseIcon,
} from 'lucide-react';
import {
  Alert, Badge, Button, FormField, Input, Textarea,
} from '@/components/ui';
import { FormSection } from '@/components/layout';
import {
  createWarehouseAction, updateWarehouseAction, deleteWarehouseAction,
  setDefaultWarehouseAction,
} from '@/features/inventory/actions';
import type { Warehouse } from '@/types/api';
import { cn } from '@/lib/utils';

type Props = {
  tenantId: string;
  initialList: Warehouse[];
};

export function WarehousesClient({ tenantId, initialList }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(initialList.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault();
        setShowForm(true);
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  return (
    <div className="space-y-4">
      {!showForm && (
        <div className="flex justify-end">
          <div className="group relative inline-flex">
            <Button variant="primary" size="sm" iconStart={<Plus size={14} />} onClick={() => setShowForm(true)} aria-keyshortcuts="F2">
              انبار جدید
            </Button>
            <span className="pointer-events-none absolute end-0 top-full z-10 mt-1.5 whitespace-nowrap rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              میانبر: <kbd className="font-mono text-[10px]">F2</kbd>
            </span>
          </div>
        </div>
      )}

      {showForm && (
        <CreateWarehouseForm
          tenantId={tenantId}
          isFirst={initialList.length === 0}
          onCancel={() => setShowForm(false)}
          onCreated={() => { setShowForm(false); router.refresh(); }}
        />
      )}

      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {initialList.length === 0 && !showForm ? (
        <div className="text-center py-12 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <WarehouseIcon size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">هنوز انباری تعریف نشده</p>
        </div>
      ) : initialList.length > 0 && (
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2 text-start w-20">کد</th>
                <th className="px-3 py-2 text-start">نام</th>
                <th className="px-3 py-2 text-start">آدرس</th>
                <th className="px-3 py-2 w-24">وضعیت</th>
                <th className="px-3 py-2 w-44"></th>
              </tr>
            </thead>
            <tbody>
              {initialList.map((wh) =>
                editingId === wh.id ? (
                  <EditWarehouseRow
                    key={wh.id} wh={wh} tenantId={tenantId}
                    onCancel={() => setEditingId(null)}
                    onSaved={() => { setEditingId(null); router.refresh(); }}
                  />
                ) : (
                  <ReadWarehouseRow
                    key={wh.id} wh={wh} tenantId={tenantId}
                    onEdit={() => { setEditingId(wh.id); setActionError(null); }}
                    onError={setActionError}
                  />
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CreateWarehouseForm({ tenantId, isFirst, onCancel, onCreated }: {
  tenantId: string; isFirst: boolean;
  onCancel: () => void; onCreated: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [isDefault, setIsDefault] = useState(isFirst);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createWarehouseAction(tenantId, {
        code, name, description, address, is_default: isDefault,
      });
      if (result.status === 'success') {
        onCreated();
      } else {
        setError(result.message ?? 'خطا در ساخت انبار');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormSection
        title="انبار جدید"
        description="مشخصات پایه انبار و وضعیت پیش‌فرض آن را تعیین کنید."
      >
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="کد انبار" required htmlFor="wh_code">
              <Input id="wh_code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="WH001" required />
            </FormField>
            <FormField label="نام" required htmlFor="wh_name">
              <Input id="wh_name" value={name} onChange={(e) => setName(e.target.value)} placeholder="انبار مرکزی" required />
            </FormField>
          </div>

          <Textarea
            id="wh_desc"
            label="توضیحات"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />

          <FormField label="آدرس" htmlFor="wh_addr">
            <Input id="wh_addr" value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="w-4 h-4" />
            انبار پیش‌فرض (در فرم‌ها به‌صورت خودکار انتخاب می‌شود)
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-primary)]">
            <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>انصراف</Button>
            <Button type="submit" variant="primary" loading={pending}>ساخت انبار</Button>
          </div>
      </FormSection>
    </form>
  );
}

function ReadWarehouseRow({ wh, tenantId, onEdit, onError }: {
  wh: Warehouse; tenantId: string;
  onEdit: () => void; onError: (msg: string | null) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const handleDelete = async () => {
    if (!await confirmAction(`انبار "${wh.name}" حذف خواهد شد. مطمئن هستید؟`)) return;
    onError(null);
    startTransition(async () => {
      const result = await deleteWarehouseAction(tenantId, wh.id);
      if (result.status === 'success') router.refresh();
      else onError(result.message ?? 'خطا');
    });
  };

  const handleSetDefault = () => {
    onError(null);
    startTransition(async () => {
      const result = await setDefaultWarehouseAction(tenantId, wh.id);
      if (result.status === 'success') router.refresh();
      else onError(result.message ?? 'خطا');
    });
  };

  return (
    <tr className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
      <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{wh.code}</td>
      <td className="px-3 py-2">
        <span className="text-[var(--text-primary)]">{wh.name}</span>
        {wh.is_default && (
          <Badge variant="info" className="ms-2 text-xs">
            <Star size={10} className="me-1" />پیش‌فرض
          </Badge>
        )}
      </td>
      <td className="px-3 py-2 text-[var(--text-secondary)] truncate max-w-xs">{wh.address || '—'}</td>
      <td className="px-3 py-2">
        {!wh.is_active && <Badge variant="warning">غیرفعال</Badge>}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-1">
          {!wh.is_default && (
            <button type="button" onClick={handleSetDefault} disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--info)] hover:bg-[var(--interactive-hover)]"
              title="انتخاب به عنوان پیش‌فرض"
            >
              <Star size={13} />
            </button>
          )}
          <button type="button" onClick={onEdit} disabled={pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
            title="ویرایش"
          >
            <Edit size={13} />
          </button>
          <button type="button" onClick={handleDelete} disabled={pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
            title="حذف"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}

function EditWarehouseRow({ wh, tenantId, onCancel, onSaved }: {
  wh: Warehouse; tenantId: string;
  onCancel: () => void; onSaved: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(wh.name);
  const [description, setDescription] = useState(wh.description);
  const [address, setAddress] = useState(wh.address);
  const [isActive, setIsActive] = useState(wh.is_active);

  const handleSave = () => {
    setError(null);
    if (!name.trim()) {
      setError('نام الزامی است');
      return;
    }
    startTransition(async () => {
      const result = await updateWarehouseAction(tenantId, wh.id, {
        name: name.trim(), description, address, is_active: isActive,
      });
      if (result.status === 'success') onSaved();
      else setError(result.message ?? 'خطا');
    });
  };

  return (
    <tr className="border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
      <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{wh.code}</td>
      <td className="px-3 py-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} className="h-9" />
        {error && <p className="mt-1 text-xs text-[var(--danger)]">{error}</p>}
      </td>
      <td className="px-3 py-2">
        <Input value={address} onChange={(e) => setAddress(e.target.value)} className="h-9" />
      </td>
      <td className="px-3 py-2">
        <label className="flex items-center gap-1 text-xs cursor-pointer">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          فعال
        </label>
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-1">
          <button type="button" onClick={handleSave} disabled={pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--success)] hover:bg-[var(--interactive-hover)]"
          >
            <Save size={13} />
          </button>
          <button type="button" onClick={onCancel} disabled={pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
          >
            <X size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
