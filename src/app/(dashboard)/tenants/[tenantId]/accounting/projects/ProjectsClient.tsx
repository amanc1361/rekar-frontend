'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Edit, Trash2, X, Save, Briefcase, Calendar, TrendingUp, CheckCircle2, Pause, XCircle, ClipboardList } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  createProjectAction, updateProjectAction, deleteProjectAction,
} from '@/features/accounting/actions';
import type { Project, ProjectStatus } from '@/features/accounting/api';

type Props = {
  tenantId: string;
  initial: Project[];
  statusFilter?: ProjectStatus;
};

const STATUS_LABELS: Record<ProjectStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger'; icon: typeof ClipboardList }> = {
  planning:    { label: 'برنامه‌ریزی', variant: 'default', icon: ClipboardList },
  in_progress: { label: 'در حال انجام', variant: 'success', icon: TrendingUp },
  on_hold:     { label: 'متوقف',       variant: 'warning', icon: Pause },
  completed:   { label: 'تکمیل‌شده',    variant: 'default', icon: CheckCircle2 },
  cancelled:   { label: 'لغو شده',     variant: 'danger',  icon: XCircle },
};

export function ProjectsClient({ tenantId, initial, statusFilter }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = async (id: string, name: string) => {
    if (!await confirmAction(`پروژه "${name}" حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteProjectAction(tenantId, id);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setItems((cur) => cur.filter((x) => x.id !== id));
      router.refresh();
    });
  };

  const handleSaved = (p: Project, isNew: boolean) => {
    if (isNew) {
      setItems((cur) => [...cur, p]);
    } else {
      setItems((cur) => cur.map((x) => (x.id === p.id ? p : x)));
    }
    setAdding(false);
    setEditingId(null);
    router.refresh();
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            پروژه‌ها
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت پروژه‌ها با بودجه، تاریخ‌ها، و گزارش‌های مالی به‌تفکیک
          </p>
        </div>
        <Button
          variant="primary"
          iconStart={<Plus size={14} />}
          onClick={() => setAdding(true)}
        >
          پروژه جدید
        </Button>
      </div>

      {/* فیلتر وضعیت */}
      <div className="flex items-center gap-2 flex-wrap">
        <Link href={`/tenants/${tenantId}/accounting/projects`}>
          <Badge variant={!statusFilter ? 'success' : 'default'}>همه ({toFa(items.length)})</Badge>
        </Link>
        {Object.entries(STATUS_LABELS).map(([k, v]) => (
          <Link key={k} href={`/tenants/${tenantId}/accounting/projects?status=${k}`}>
            <Badge variant={statusFilter === k ? v.variant : 'default'}>{v.label}</Badge>
          </Link>
        ))}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {adding && (
        <Card>
          <CardContent className="p-4">
            <ProjectForm
              tenantId={tenantId}
              onCancel={() => setAdding(false)}
              onSaved={(p) => handleSaved(p, true)}
            />
          </CardContent>
        </Card>
      )}

      {items.length === 0 && !adding ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Briefcase size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">پروژه‌ای وجود ندارد</h3>
            <Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setAdding(true)}>
              ساخت پروژه
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((p) => (
            editingId === p.id ? (
              <Card key={p.id} className="md:col-span-2 lg:col-span-3">
                <CardContent className="p-4">
                  <ProjectForm
                    tenantId={tenantId}
                    existing={p}
                    onCancel={() => setEditingId(null)}
                    onSaved={(np) => handleSaved(np, false)}
                  />
                </CardContent>
              </Card>
            ) : (
              <ProjectCard
                key={p.id}
                project={p}
                onEdit={() => setEditingId(p.id)}
                onDelete={() => handleDelete(p.id, p.name)}
                pending={pending}
              />
            )
          ))}
        </div>
      )}
    </div>
  );
}

// ── Project Card ──────────────────────────────────────────────

function ProjectCard({
  project, onEdit, onDelete, pending,
}: {
  project: Project;
  onEdit: () => void;
  onDelete: () => void;
  pending: boolean;
}) {
  const meta = STATUS_LABELS[project.status] || STATUS_LABELS.planning;
  const Icon = meta.icon;
  const budget = parseFloat(project.budget_amount) || 0;
  const contract = parseFloat(project.contract_amount) || 0;

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">{project.code}</span>
              <Badge variant={meta.variant}>{meta.label}</Badge>
            </div>
            <h3 className="font-semibold text-[var(--text-primary)] truncate">{project.name}</h3>
            {project.description && (
              <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">{project.description}</p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button" onClick={onEdit} disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]"
            >
              <Edit size={13} />
            </button>
            <button
              type="button" onClick={onDelete} disabled={pending}
              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 rounded bg-[var(--bg-secondary)]">
            <div className="text-[var(--text-tertiary)]">بودجه</div>
            <div className="font-semibold tabular-nums mt-0.5">{formatNumber(budget)}</div>
          </div>
          <div className="p-2 rounded bg-[var(--bg-secondary)]">
            <div className="text-[var(--text-tertiary)]">قرارداد</div>
            <div className="font-semibold tabular-nums mt-0.5">{formatNumber(contract)}</div>
          </div>
        </div>

        {(project.start_date || project.end_date) && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]" dir="ltr">
            <Calendar size={12} />
            <span className="tabular-nums">
              {project.start_date ? formatIsoJalali(project.start_date) : '?'}
              {' → '}
              {project.end_date ? formatIsoJalali(project.end_date) : '?'}
            </span>
          </div>
        )}

        {project.progress_percent > 0 && (
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[var(--text-tertiary)]">پیشرفت</span>
              <span className="font-semibold tabular-nums">{toFa(project.progress_percent)}%</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className="h-full bg-[var(--success)]"
                style={{ width: `${project.progress_percent}%` }}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Form ─────────────────────────────────────────────────────

function ProjectForm({
  tenantId, existing, onCancel, onSaved,
}: {
  tenantId: string;
  existing?: Project;
  onCancel: () => void;
  onSaved: (p: Project) => void;
}) {
  const [code, setCode] = useState(existing?.code || '');
  const [name, setName] = useState(existing?.name || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [status, setStatus] = useState<ProjectStatus>(existing?.status || 'planning');
  const [budgetAmount, setBudgetAmount] = useState(existing?.budget_amount || '0');
  const [contractAmount, setContractAmount] = useState(existing?.contract_amount || '0');
  const [startDate, setStartDate] = useState(existing?.start_date || '');
  const [endDate, setEndDate] = useState(existing?.end_date || '');
  const [progressPercent, setProgressPercent] = useState(existing?.progress_percent || 0);
  const [notes, setNotes] = useState(existing?.notes || '');
  const [isActive, setIsActive] = useState(existing?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isEditing = !!existing;

  const handleSubmit = () => {
    if (!name.trim()) {
      setError('نام پروژه الزامی است');
      return;
    }
    setError(null);
    startTransition(async () => {
      const baseReq = {
        name, description, status,
        budget_amount: budgetAmount, contract_amount: contractAmount,
        start_date: startDate || null, end_date: endDate || null,
        notes,
      };
      const r = isEditing
        ? await updateProjectAction(tenantId, existing!.id, {
            ...baseReq, progress_percent: progressPercent, is_active: isActive,
          })
        : await createProjectAction(tenantId, { ...baseReq, code: code || undefined });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      onSaved(r.data);
    });
  };

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-[var(--text-primary)] mb-2">
        {isEditing ? `ویرایش پروژه ${existing.code}` : 'پروژه جدید'}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {!isEditing && (
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">کد (خودکار اگر خالی)</label>
            <input
              type="text" value={code} onChange={(e) => setCode(e.target.value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              placeholder="PRJ-001"
            />
          </div>
        )}
        <div className={isEditing ? 'md:col-span-2' : ''}>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            نام پروژه <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text" value={name} onChange={(e) => setName(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">وضعیت</label>
          <select
            value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs text-[var(--text-tertiary)] mb-1">شرح</label>
        <textarea
          value={description} onChange={(e) => setDescription(e.target.value)}
          disabled={pending} rows={2}
          className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm resize-none"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">بودجه پروژه</label>
          <input
            type="text" value={budgetAmount} onChange={(e) => setBudgetAmount(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">مبلغ قرارداد</label>
          <input
            type="text" value={contractAmount} onChange={(e) => setContractAmount(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ شروع</label>
          <JalaliDateInput value={startDate} onChange={(value) => setStartDate(value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ پایان</label>
          <JalaliDateInput value={endDate} onChange={(value) => setEndDate(value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        {isEditing && (
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              پیشرفت ({toFa(progressPercent)}%)
            </label>
            <input
              type="range" min={0} max={100} value={progressPercent}
              onChange={(e) => setProgressPercent(parseInt(e.target.value, 10))}
              disabled={pending}
              className="w-full mt-2"
            />
          </div>
        )}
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
            disabled={pending} className="w-4 h-4"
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
          {isEditing ? 'ذخیره' : 'ساخت پروژه'}
        </Button>
      </div>
    </div>
  );
}
