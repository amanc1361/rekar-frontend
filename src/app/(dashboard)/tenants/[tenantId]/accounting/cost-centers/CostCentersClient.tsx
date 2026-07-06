'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, Edit, Trash2, X, Save, Building2, Users,
  Briefcase, Cog, Factory, MoreHorizontal,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import {
  createCostCenterAction, updateCostCenterAction, deleteCostCenterAction,
} from '@/features/accounting/actions';
import type { CostCenter, CostCenterType } from '@/features/accounting/api';

type Props = {
  tenantId: string;
  initial: CostCenter[];
};

const CENTER_TYPE_LABELS: Record<CostCenterType, { label: string; icon: typeof Building2; color: string }> = {
  branch:       { label: 'شعبه',      icon: Building2,    color: 'text-[var(--info,#1e40af)]' },
  department:   { label: 'بخش',       icon: Briefcase,    color: 'text-[var(--text-primary)]' },
  team:         { label: 'تیم',       icon: Users,        color: 'text-[var(--success,#15803d)]' },
  machine:      { label: 'تجهیز',     icon: Cog,          color: 'text-[var(--warning,#92400e)]' },
  product_line: { label: 'خط تولید',  icon: Factory,      color: 'text-purple-600' },
  other:        { label: 'سایر',      icon: MoreHorizontal, color: 'text-[var(--text-tertiary)]' },
};

export function CostCentersClient({ tenantId, initial }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingParent, setAddingParent] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = async (id: string, name: string) => {
    if (!await confirmAction(`مرکز هزینه "${name}" حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteCostCenterAction(tenantId, id);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setItems((cur) => cur.filter((x) => x.id !== id));
      router.refresh();
    });
  };

  const handleSaved = (cc: CostCenter, isNew: boolean) => {
    if (isNew) {
      setItems((cur) => [...cur, cc].sort((a, b) => a.path.localeCompare(b.path)));
    } else {
      setItems((cur) => cur.map((x) => (x.id === cc.id ? cc : x)));
    }
    setEditingId(null);
    setAddingParent(undefined);
    router.refresh();
  };

  // ساخت ساختار درختی
  const tree = buildTree(items);

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            مراکز هزینه
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت شعبه‌ها، بخش‌ها، تیم‌ها و سایر مراکز هزینه
          </p>
        </div>
        <Button
          variant="primary"
          iconStart={<Plus size={14} />}
          onClick={() => setAddingParent(null)}
        >
          مرکز جدید
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {addingParent !== undefined && (
        <Card>
          <CardContent className="p-4">
            <CostCenterForm
              tenantId={tenantId}
              parentId={addingParent}
              allCenters={items}
              onCancel={() => setAddingParent(undefined)}
              onSaved={(cc) => handleSaved(cc, true)}
            />
          </CardContent>
        </Card>
      )}

      {items.length === 0 && addingParent === undefined ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Building2 size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">مرکز هزینه‌ای وجود ندارد</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              برای شروع، اولین مرکز هزینه را اضافه کنید
            </p>
            <Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setAddingParent(null)}>
              ساخت مرکز هزینه
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2 text-start">کد / نام</th>
                  <th className="px-4 py-2 text-start w-28">نوع</th>
                  <th className="px-4 py-2 text-end w-40">بودجه سالانه</th>
                  <th className="px-4 py-2 text-start">آدرس</th>
                  <th className="px-4 py-2 text-start w-20">وضعیت</th>
                  <th className="px-4 py-2 text-end w-32"></th>
                </tr>
              </thead>
              <tbody>
                {renderTree(tree, 0, {
                  editingId, items, tenantId, pending,
                  onEdit: setEditingId,
                  onAddChild: setAddingParent,
                  onDelete: handleDelete,
                  onCancel: () => setEditingId(null),
                  onSaved: (cc) => handleSaved(cc, false),
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── helpers ──────────────────────────────────────────────────────

type TreeNode = CostCenter & { children: TreeNode[] };

function buildTree(items: CostCenter[]): TreeNode[] {
  const map = new Map<string, TreeNode>();
  items.forEach((it) => map.set(it.id, { ...it, children: [] }));
  const roots: TreeNode[] = [];
  map.forEach((node) => {
    if (node.parent_id && map.has(node.parent_id)) {
      map.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  // sort
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.code.localeCompare(b.code));
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);
  return roots;
}

type RenderCtx = {
  editingId: string | null;
  items: CostCenter[];
  tenantId: string;
  pending: boolean;
  onEdit: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onDelete: (id: string, name: string) => void;
  onCancel: () => void;
  onSaved: (cc: CostCenter) => void;
};

function renderTree(nodes: TreeNode[], depth: number, ctx: RenderCtx): React.ReactElement[] {
  const rows: React.ReactElement[] = [];
  for (const node of nodes) {
    if (ctx.editingId === node.id) {
      rows.push(
        <tr key={node.id} className="border-t border-[var(--border-primary)] bg-[var(--bg-secondary)]/30">
          <td colSpan={6} className="p-3">
            <CostCenterForm
              tenantId={ctx.tenantId}
              existing={node}
              parentId={node.parent_id || null}
              allCenters={ctx.items}
              onCancel={ctx.onCancel}
              onSaved={ctx.onSaved}
            />
          </td>
        </tr>
      );
    } else {
      rows.push(<CostCenterRow key={node.id} node={node} depth={depth} ctx={ctx} />);
    }
    if (node.children.length > 0) {
      rows.push(...renderTree(node.children, depth + 1, ctx));
    }
  }
  return rows;
}

function CostCenterRow({ node, depth, ctx }: { node: TreeNode; depth: number; ctx: RenderCtx }) {
  const meta = CENTER_TYPE_LABELS[node.center_type] || CENTER_TYPE_LABELS.other;
  const Icon = meta.icon;
  return (
    <tr className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/50">
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2" style={{ paddingInlineStart: `${depth * 16}px` }}>
          {depth > 0 && <span className="text-[var(--text-tertiary)]">└</span>}
          <Icon size={14} className={meta.color} />
          <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">{node.code}</span>
          <span className="font-medium">{node.name}</span>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <span className={`text-xs font-semibold ${meta.color}`}>{meta.label}</span>
      </td>
      <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(node.annual_budget)}</td>
      <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)]">{node.address || '—'}</td>
      <td className="px-4 py-2.5">
        {node.is_active ? (
          <Badge variant="success">فعال</Badge>
        ) : (
          <Badge variant="default">غیرفعال</Badge>
        )}
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center justify-end gap-1">
          <button
            type="button" title="افزودن زیرمرکز"
            onClick={() => ctx.onAddChild(node.id)}
            disabled={ctx.pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
          >
            <Plus size={13} />
          </button>
          <button
            type="button" title="ویرایش"
            onClick={() => ctx.onEdit(node.id)}
            disabled={ctx.pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
          >
            <Edit size={13} />
          </button>
          <button
            type="button" title="حذف"
            onClick={() => ctx.onDelete(node.id, node.name)}
            disabled={ctx.pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ── Form ────────────────────────────────────────────────────────

function CostCenterForm({
  tenantId, existing, parentId, allCenters, onCancel, onSaved,
}: {
  tenantId: string;
  existing?: CostCenter;
  parentId?: string | null;
  allCenters: CostCenter[];
  onCancel: () => void;
  onSaved: (cc: CostCenter) => void;
}) {
  const [code, setCode] = useState(existing?.code || '');
  const [name, setName] = useState(existing?.name || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [centerType, setCenterType] = useState<CostCenterType>(existing?.center_type || 'department');
  const [annualBudget, setAnnualBudget] = useState(existing?.annual_budget || '0');
  const [address, setAddress] = useState(existing?.address || '');
  const [notes, setNotes] = useState(existing?.notes || '');
  const [isActive, setIsActive] = useState(existing?.is_active ?? true);
  const [selectedParent, setSelectedParent] = useState<string | null>(parentId ?? existing?.parent_id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isEditing = !!existing;

  const handleSubmit = () => {
    if (!name.trim()) {
      setError('نام الزامی است');
      return;
    }
    setError(null);
    startTransition(async () => {
      const req = {
        name, description, parent_id: selectedParent,
        center_type: centerType, annual_budget: annualBudget,
        address, notes,
      };
      const r = isEditing
        ? await updateCostCenterAction(tenantId, existing!.id, { ...req, is_active: isActive })
        : await createCostCenterAction(tenantId, { ...req, code: code || undefined });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      onSaved(r.data);
    });
  };

  // parents valid: غیر از خود + فرزندان
  const availableParents = allCenters.filter((c) =>
    !existing || (c.id !== existing.id && !c.path.startsWith(existing.path + '/'))
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {!isEditing && (
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">کد (خودکار اگر خالی)</label>
            <input
              type="text" value={code} onChange={(e) => setCode(e.target.value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              placeholder="مثلاً CC-001"
            />
          </div>
        )}
        <div className={isEditing ? 'md:col-span-2' : ''}>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            نام <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text" value={name} onChange={(e) => setName(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            placeholder="مثلاً دفتر مرکزی تهران"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">نوع</label>
          <select
            value={centerType} onChange={(e) => setCenterType(e.target.value as CostCenterType)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            {Object.entries(CENTER_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">مرکز والد</label>
          <select
            value={selectedParent || ''}
            onChange={(e) => setSelectedParent(e.target.value || null)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            <option value="">— ریشه —</option>
            {availableParents.map((p) => (
              <option key={p.id} value={p.id}>
                {'  '.repeat(p.level)}{p.code} - {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">بودجه سالانه</label>
          <input
            type="text" value={annualBudget} onChange={(e) => setAnnualBudget(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
            placeholder="0"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">آدرس</label>
          <input
            type="text" value={address} onChange={(e) => setAddress(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
        <textarea
          value={notes} onChange={(e) => setNotes(e.target.value)}
          disabled={pending} rows={2}
          className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
        />
      </div>

      {isEditing && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)}
            disabled={pending}
            className="w-4 h-4"
          />
          فعال
        </label>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending} iconStart={<X size={14} />}>
          انصراف
        </Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending} iconStart={<Save size={14} />}>
          {isEditing ? 'ذخیره تغییرات' : 'ساخت مرکز'}
        </Button>
      </div>
    </div>
  );
}
