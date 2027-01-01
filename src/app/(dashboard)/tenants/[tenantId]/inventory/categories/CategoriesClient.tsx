'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';
import { useClaimLocalShortcuts } from '@/components/keyboard/localShortcuts';


import { useEffect, useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, Edit, Trash2, Save, X, ChevronLeft, ChevronDown, FolderTree,
} from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  createCategoryAction, updateCategoryAction, deleteCategoryAction,
} from '@/features/inventory/actions';
import type { ProductCategory } from '@/types/api';

type Props = {
  tenantId: string;
  initialList: ProductCategory[];
};

type TreeNode = ProductCategory & { children: TreeNode[] };

function buildTree(items: ProductCategory[]): TreeNode[] {
  const map = new Map<string, TreeNode>();
  for (const it of items) map.set(it.id, { ...it, children: [] });

  const roots: TreeNode[] = [];
  for (const it of items) {
    const node = map.get(it.id)!;
    if (it.parent_id && map.has(it.parent_id)) {
      map.get(it.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export function CategoriesClient({ tenantId, initialList }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(initialList.length === 0);
  const [newParentId, setNewParentId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const tree = useMemo(() => buildTree(initialList), [initialList]);

  useClaimLocalShortcuts(['F2']);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault();
        setNewParentId(null);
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
            <Button
              variant="primary" size="sm" iconStart={<Plus size={14} />}
              onClick={() => { setNewParentId(null); setShowForm(true); }}
              aria-keyshortcuts="F2"
            >
              دسته جدید (ریشه)
            </Button>
            <span className="pointer-events-none absolute end-0 top-full z-10 mt-1.5 whitespace-nowrap rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              میانبر: <kbd className="font-mono text-[10px]">F2</kbd>
            </span>
          </div>
        </div>
      )}

      {showForm && (
        <CreateForm
          tenantId={tenantId}
          parentId={newParentId}
          parents={initialList}
          onCancel={() => setShowForm(false)}
          onCreated={() => { setShowForm(false); router.refresh(); }}
        />
      )}

      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {tree.length === 0 && !showForm ? (
        <div className="text-center py-12 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
          <FolderTree size={28} className="mx-auto text-[var(--text-tertiary)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            هنوز دسته‌بندی تعریف نشده
          </p>
        </div>
      ) : tree.length > 0 && (
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          {tree.map((node) => (
            <TreeRow
              key={node.id} node={node} depth={0} tenantId={tenantId}
              editingId={editingId} setEditingId={setEditingId}
              onAddChild={(parentId) => { setNewParentId(parentId); setShowForm(true); }}
              onError={setActionError}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CreateForm({ tenantId, parentId, parents, onCancel, onCreated }: {
  tenantId: string;
  parentId: string | null;
  parents: ProductCategory[];
  onCancel: () => void;
  onCreated: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [chosenParentId, setChosenParentId] = useState<string | null>(parentId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) { setError('نام الزامی است'); return; }

    startTransition(async () => {
      const result = await createCategoryAction(tenantId, {
        parent_id: chosenParentId, code: code.trim() || undefined, name: name.trim(),
        description: description.trim() || undefined,
      });
      if (result.status === 'success') onCreated();
      else setError(result.message ?? 'خطا');
    });
  };

  const parent = chosenParentId ? parents.find((p) => p.id === chosenParentId) : null;

  return (
    <Card>
      <CardContent className="p-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <FormField label="والد" htmlFor="c_parent">
            <select
              id="c_parent" value={chosenParentId ?? ''}
              onChange={(e) => setChosenParentId(e.target.value || null)}
              className={cn('h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]')}
            >
              <option value="">— ریشه —</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>{p.path || p.name}</option>
              ))}
            </select>
            {parent && (
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                در {parent.path || parent.name}
              </p>
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-3">
            <FormField label="کد گروه" htmlFor="c_code" hint="اختیاری؛ پیشوند کد کالاها">
              <Input id="c_code" value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" placeholder="مثلاً 1201" />
            </FormField>
            <FormField label="نام" required htmlFor="c_name">
              <Input id="c_name" value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">
            اگر گروه کد داشته باشد، کد کالاهای جدیدِ این گروه خودکار با آن شروع می‌شود (مثلاً ۱۲۰۱ ← ۱۲۰۱۰۰۰۱، ۱۲۰۱۰۰۰۲، …).
          </p>

          <FormField label="توضیحات" htmlFor="c_desc">
            <Input id="c_desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-primary)]">
            <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>انصراف</Button>
            <Button type="submit" variant="primary" loading={pending}>ساخت</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function TreeRow({
  node, depth, tenantId, editingId, setEditingId, onAddChild, onError,
}: {
  node: TreeNode;
  depth: number;
  tenantId: string;
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  onAddChild: (parentId: string) => void;
  onError: (msg: string | null) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState(true);
  const [code, setCode] = useState(node.code ?? '');
  const [name, setName] = useState(node.name);
  const [description, setDescription] = useState(node.description);

  const isEditing = editingId === node.id;
  const hasChildren = node.children.length > 0;

  const handleSave = () => {
    onError(null);
    if (!name.trim()) { onError('نام الزامی است'); return; }
    startTransition(async () => {
      const result = await updateCategoryAction(tenantId, node.id, { code: code.trim(), name: name.trim(), description });
      if (result.status === 'success') { setEditingId(null); router.refresh(); }
      else onError(result.message ?? 'خطا');
    });
  };

  const handleDelete = async () => {
    if (!await confirmAction(`دسته‌بندی "${node.name}" حذف می‌شود.\nنکته: دسته‌بندی‌های دارای فرزند یا کالا قابل حذف نیستند.`)) return;
    onError(null);
    startTransition(async () => {
      const result = await deleteCategoryAction(tenantId, node.id);
      if (result.status === 'success') router.refresh();
      else onError(result.message ?? 'خطا');
    });
  };

  return (
    <>
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]',
          isEditing && 'bg-[var(--bg-secondary)]'
        )}
        style={{ paddingInlineStart: `${depth * 24 + 12}px` }}
      >
        {hasChildren ? (
          <button
            type="button" onClick={() => setExpanded(!expanded)}
            className="w-5 h-5 flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronLeft size={14} />}
          </button>
        ) : <div className="w-5 h-5 shrink-0" />}

        {isEditing ? (
          <div className="flex-1 flex items-center gap-2">
            <div className="w-28 shrink-0">
              <Input
                value={code} onChange={(e) => setCode(e.target.value)}
                className="h-9" placeholder="کد گروه" dir="ltr"
              />
            </div>
            <Input
              value={name} onChange={(e) => setName(e.target.value)}
              className="h-9" placeholder="نام"
            />
            <Input
              value={description ?? ''} onChange={(e) => setDescription(e.target.value)}
              className="h-9 max-w-xs" placeholder="توضیحات"
            />
            <button
              type="button" onClick={handleSave} disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--success)] hover:bg-[var(--interactive-hover)]"
            ><Save size={13} /></button>
            <button
              type="button" onClick={() => { setEditingId(null); setCode(node.code ?? ''); setName(node.name); setDescription(node.description); }} disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)]"
            ><X size={13} /></button>
          </div>
        ) : (
          <>
            <FolderTree size={14} className="text-[var(--text-tertiary)] shrink-0" />
            {node.code && (
              <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]" dir="ltr">{node.code}</span>
            )}
            <span className="font-medium text-[var(--text-primary)]">{node.name}</span>
            {node.description && (
              <span className="text-xs text-[var(--text-tertiary)] truncate">— {node.description}</span>
            )}
            <div className="ms-auto flex items-center gap-1">
              <button
                type="button" onClick={() => onAddChild(node.id)} disabled={pending}
                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--info)] hover:bg-[var(--interactive-hover)]"
                title="افزودن زیردسته"
              ><Plus size={13} /></button>
              <button
                type="button" onClick={() => setEditingId(node.id)} disabled={pending}
                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
                title="ویرایش"
              ><Edit size={13} /></button>
              <button
                type="button" onClick={handleDelete} disabled={pending}
                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                title="حذف"
              ><Trash2 size={13} /></button>
            </div>
          </>
        )}
      </div>

      {expanded && node.children.map((child) => (
        <TreeRow
          key={child.id} node={child} depth={depth + 1} tenantId={tenantId}
          editingId={editingId} setEditingId={setEditingId}
          onAddChild={onAddChild} onError={onError}
        />
      ))}
    </>
  );
}
