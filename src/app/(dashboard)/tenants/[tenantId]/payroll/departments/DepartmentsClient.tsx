'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, Save, X as XIcon, Building2 } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  createDepartmentAction, updateDepartmentAction, deleteDepartmentAction,
} from '@/features/payroll/actions';
import type { Department } from '@/features/payroll/types';

type Props = {
  tenantId: string;
  initialItems: Department[];
};

export function DepartmentsClient({ tenantId, initialItems }: Props) {
  const router = useRouter();
  const [items] = useState(initialItems);
  const [showNew, setShowNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // New form
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Edit form
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editActive, setEditActive] = useState(true);

  function startEdit(d: Department) {
    setEditingId(d.id);
    setEditName(d.name);
    setEditDesc(d.description);
    setEditActive(d.is_active);
    setError(null);
  }

  function onCreate() {
    setError(null);
    if (!newCode.trim() || !newName.trim()) {
      setError('کد و نام الزامی‌اند');
      return;
    }
    startTransition(async () => {
      const r = await createDepartmentAction(tenantId, {
        code: newCode.trim(), name: newName.trim(),
        description: newDesc.trim() || undefined, is_active: true,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setNewCode(''); setNewName(''); setNewDesc(''); setShowNew(false);
      router.refresh();
    });
  }

  function onUpdate(id: string) {
    setError(null);
    if (!editName.trim()) {
      setError('نام دپارتمان الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await updateDepartmentAction(tenantId, id, {
        name: editName.trim(), description: editDesc.trim() || undefined, is_active: editActive,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setEditingId(null);
      router.refresh();
    });
  }

  async function onDelete(id: string) {
    if (!await confirmAction('این دپارتمان حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteDepartmentAction(tenantId, id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          onClick={() => setShowNew((v) => !v)}
          iconStart={showNew ? undefined : <Plus size={14} />}
        >
          {showNew ? 'بستن' : 'دپارتمان جدید'}
        </Button>
      </div>

      {showNew && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <h3 className="font-semibold">دپارتمان جدید</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormField label="کد" required>
                <Input value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="مثل: SALES" dir="ltr" />
              </FormField>
              <FormField label="نام" required>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="مثل: واحد فروش" />
              </FormField>
              <FormField label="توضیحات">
                <Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
              </FormField>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowNew(false)} disabled={pending}>انصراف</Button>
              <Button onClick={onCreate} loading={pending} iconStart={<Save size={14} />}>ذخیره</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Building2 size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">هنوز دپارتمانی تعریف نشده است</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3 w-32">کد</th>
                <th className="text-right font-medium px-4 py-3">نام</th>
                <th className="text-right font-medium px-4 py-3">توضیحات</th>
                <th className="text-center font-medium px-4 py-3 w-24">وضعیت</th>
                <th className="text-end font-medium px-4 py-3 w-32"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                editingId === d.id ? (
                  <tr key={d.id} className="border-t border-[var(--border-secondary)] bg-[var(--bg-secondary)]">
                    <td className="px-4 py-2 font-mono text-xs tabular-nums">{d.code}</td>
                    <td className="px-4 py-2">
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    </td>
                    <td className="px-4 py-2">
                      <Input value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
                    </td>
                    <td className="px-4 py-2 text-center">
                      <label className="flex items-center justify-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editActive}
                          onChange={(e) => setEditActive(e.target.checked)}
                          className="h-4 w-4 accent-[var(--brand-primary)]"
                        />
                        <span className="text-xs">فعال</span>
                      </label>
                    </td>
                    <td className="px-4 py-2 text-end">
                      <div className="flex gap-1 justify-end">
                        <Button onClick={() => onUpdate(d.id)} loading={pending} iconStart={<Save size={14} />}>
                          ذخیره
                        </Button>
                        <Button variant="ghost" onClick={() => setEditingId(null)} iconStart={<XIcon size={14} />}>
                          انصراف
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={d.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">{d.code}</td>
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3 text-[var(--text-tertiary)]">{d.description || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      {d.is_active ? <Badge variant="success" size="sm">فعال</Badge> : <Badge variant="warning" size="sm">غیرفعال</Badge>}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="flex gap-1 justify-end">
                        <button
                          onClick={() => startEdit(d)}
                          className="p-1.5 rounded text-[var(--text-tertiary)] hover:text-[var(--brand-primary)] hover:bg-[var(--interactive-hover)]"
                          title="ویرایش"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => onDelete(d.id)}
                          className="p-1.5 rounded text-[var(--text-tertiary)] hover:text-[var(--brand-danger)] hover:bg-[var(--interactive-hover)]"
                          title="حذف"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
