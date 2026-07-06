'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, Save, X as XIcon, Briefcase } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  createPositionAction, updatePositionAction, deletePositionAction,
} from '@/features/payroll/actions';
import type { Position, Department } from '@/features/payroll/types';

type Props = {
  tenantId: string;
  initialItems: Position[];
  departments: Department[];
};

export function PositionsClient({ tenantId, initialItems, departments }: Props) {
  const router = useRouter();
  const [items] = useState(initialItems);
  const [showNew, setShowNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [editTitle, setEditTitle] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editActive, setEditActive] = useState(true);

  function startEdit(p: Position) {
    setEditingId(p.id);
    setEditTitle(p.title);
    setEditDept(p.department_id ?? '');
    setEditDesc(p.description);
    setEditActive(p.is_active);
    setError(null);
  }

  function onCreate() {
    setError(null);
    if (!newCode.trim() || !newTitle.trim()) {
      setError('کد و عنوان الزامی‌اند');
      return;
    }
    startTransition(async () => {
      const r = await createPositionAction(tenantId, {
        code: newCode.trim(), title: newTitle.trim(),
        department_id: newDept || undefined,
        description: newDesc.trim() || undefined, is_active: true,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setNewCode(''); setNewTitle(''); setNewDept(''); setNewDesc(''); setShowNew(false);
      router.refresh();
    });
  }

  function onUpdate(id: string) {
    setError(null);
    if (!editTitle.trim()) {
      setError('عنوان سمت الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await updatePositionAction(tenantId, id, {
        title: editTitle.trim(),
        department_id: editDept || undefined,
        description: editDesc.trim() || undefined,
        is_active: editActive,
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
    if (!await confirmAction('این سمت حذف شود؟')) return;
    startTransition(async () => {
      const r = await deletePositionAction(tenantId, id);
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
          {showNew ? 'بستن' : 'سمت جدید'}
        </Button>
      </div>

      {showNew && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <h3 className="font-semibold">سمت جدید</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField label="کد" required>
                <Input value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="مثل: SE-01" dir="ltr" />
              </FormField>
              <FormField label="عنوان" required>
                <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="مثل: کارشناس فروش" />
              </FormField>
              <FormField label="دپارتمان">
                <select
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
                >
                  <option value="">—</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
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
            <Briefcase size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">هنوز سمتی تعریف نشده است</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3 w-32">کد</th>
                <th className="text-right font-medium px-4 py-3">عنوان</th>
                <th className="text-right font-medium px-4 py-3">دپارتمان</th>
                <th className="text-center font-medium px-4 py-3 w-24">وضعیت</th>
                <th className="text-end font-medium px-4 py-3 w-32"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                editingId === p.id ? (
                  <tr key={p.id} className="border-t border-[var(--border-secondary)] bg-[var(--bg-secondary)]">
                    <td className="px-4 py-2 font-mono text-xs tabular-nums">{p.code}</td>
                    <td className="px-4 py-2">
                      <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={editDept}
                        onChange={(e) => setEditDept(e.target.value)}
                        className="w-full h-9 px-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] text-sm"
                      >
                        <option value="">—</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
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
                        <Button onClick={() => onUpdate(p.id)} loading={pending} iconStart={<Save size={14} />}>
                          ذخیره
                        </Button>
                        <Button variant="ghost" onClick={() => setEditingId(null)} iconStart={<XIcon size={14} />}>
                          انصراف
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={p.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">{p.code}</td>
                    <td className="px-4 py-3 font-medium">{p.title}</td>
                    <td className="px-4 py-3 text-[var(--text-tertiary)]">{p.department_name || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      {p.is_active ? <Badge variant="success" size="sm">فعال</Badge> : <Badge variant="warning" size="sm">غیرفعال</Badge>}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="flex gap-1 justify-end">
                        <button
                          onClick={() => startEdit(p)}
                          className="p-1.5 rounded text-[var(--text-tertiary)] hover:text-[var(--brand-primary)] hover:bg-[var(--interactive-hover)]"
                          title="ویرایش"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => onDelete(p.id)}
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
