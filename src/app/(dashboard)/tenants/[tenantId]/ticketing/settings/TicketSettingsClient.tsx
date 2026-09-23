'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Tags, AlarmClock, Plus, Pencil, Trash2, Users, X } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input, Select } from '@/components/ui';
import { FormSection } from '@/components/layout';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { toFa } from '@/lib/utils';
import {
  createDepartmentAction, updateDepartmentAction, deleteDepartmentAction,
  listDepartmentMembersAction, addDepartmentMemberAction, removeDepartmentMemberAction,
  createTicketCategoryAction, updateTicketCategoryAction, deleteTicketCategoryAction,
  createSLAAction, updateSLAAction, deleteSLAAction,
} from '@/features/ticketing/actions';
import { TICKET_PRIORITY_LABELS, formatMinutes } from '@/features/ticketing/helpers';
import type {
  TicketCategory, TicketDepartment, TicketDepartmentMember, TicketPriority, TicketSLAPolicy,
} from '@/features/ticketing/types';

type Member = { user_id: string; full_name: string };

type Props = {
  tenantId: string;
  canEdit: boolean;
  departments: TicketDepartment[];
  categories: TicketCategory[];
  slaPolicies: TicketSLAPolicy[];
  members: Member[];
  loadError: string | null;
};

type R = { status: 'success' } | { status: 'error'; message: string };

export function TicketSettingsClient({ tenantId, canEdit, departments, categories, slaPolicies, members, loadError }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(loadError);
  const [notice, setNotice] = useState<string | null>(null);

  const run = (fn: () => Promise<R>, ok: string, after?: () => void) => {
    setError(null);
    setNotice(null);
    start(async () => {
      const r = await fn();
      if (r.status === 'success') {
        setNotice(ok);
        after?.();
        router.refresh();
      } else {
        setError(r.message);
      }
    });
  };

  const confirmDelete = async (what: string) =>
    confirmAction(`«${what}» حذف شود؟ تیکت‌های قبلی حفظ می‌شوند ولی این مورد از آن‌ها جدا می‌شود.`);

  return (
    <div className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}
      {!canEdit && <Alert variant="info">شما فقط اجازه‌ی مشاهده‌ی تنظیمات را دارید.</Alert>}

      <DepartmentsSection
        tenantId={tenantId} canEdit={canEdit} pending={pending} items={departments} members={members}
        run={run} confirmDelete={confirmDelete}
      />
      <CategoriesSection
        tenantId={tenantId} canEdit={canEdit} pending={pending} items={categories} departments={departments}
        run={run} confirmDelete={confirmDelete}
      />
      <SLASection
        tenantId={tenantId} canEdit={canEdit} pending={pending} items={slaPolicies} categories={categories}
        run={run} confirmDelete={confirmDelete}
      />
    </div>
  );
}

type SectionProps<T> = {
  tenantId: string;
  canEdit: boolean;
  pending: boolean;
  items: T[];
  run: (fn: () => Promise<R>, ok: string, after?: () => void) => void;
  confirmDelete: (what: string) => Promise<boolean>;
};

// ── واحدها ───────────────────────────────────────────────────────

function DepartmentsSection({ tenantId, canEdit, pending, items, members, run, confirmDelete }:
  SectionProps<TicketDepartment> & { members: Member[] }) {
  const empty = { code: '', name: '', description: '', lead_user_id: '' };
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState(empty);
  const [openMembers, setOpenMembers] = useState<string | null>(null);

  const startEdit = (d?: TicketDepartment) => {
    setEditing(d ? d.id : 'new');
    setForm(d ? { code: d.code, name: d.name, description: d.description, lead_user_id: d.lead_user_id ?? '' } : empty);
  };

  const save = () => {
    const input = { ...form, lead_user_id: form.lead_user_id || null };
    run(
      () => (editing === 'new'
        ? createDepartmentAction(tenantId, input)
        : updateDepartmentAction(tenantId, editing!, input)),
      'واحد ذخیره شد',
      () => setEditing(null),
    );
  };

  return (
    <FormSection
      title="واحدهای پشتیبانی"
      description="تیکت هر دسته به واحد مربوطش می‌رود. تیکتِ بدون کارشناس به مسئول واحد ارجاع می‌شود."
      actions={canEdit && editing === null ? (
        <Button type="button" size="sm" variant="secondary" iconStart={<Plus size={14} />} onClick={() => startEdit()}>واحد جدید</Button>
      ) : undefined}
    >
      {editing !== null && (
        <div className="grid gap-2 rounded-lg border border-dashed border-[var(--border-primary)] p-3 md:grid-cols-4">
          <FormField label="کد" required>
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} disabled={editing !== 'new'} dir="ltr" placeholder="finance" />
          </FormField>
          <FormField label="نام" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="واحد مالی" />
          </FormField>
          <FormField label="مسئول واحد">
            <Select value={form.lead_user_id} onChange={(e) => setForm({ ...form, lead_user_id: e.target.value })}>
              <option value="">— ندارد —</option>
              {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.full_name}</option>)}
            </Select>
          </FormField>
          <FormField label="توضیح">
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          <div className="flex gap-2 md:col-span-4">
            <Button type="button" size="sm" loading={pending} onClick={save}>ذخیره</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>انصراف</Button>
          </div>
        </div>
      )}

      <ul className="divide-y divide-[var(--border-primary)]">
        {items.map((d) => (
          <li key={d.id} className="py-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <Building2 size={16} className="text-[var(--text-tertiary)]" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {d.name}
                  <span className="ms-2 font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{d.code}</span>
                  {!d.is_active && <Badge size="sm" className="ms-2">غیرفعال</Badge>}
                </p>
                <p className="text-xs text-[var(--text-tertiary)]">
                  مسئول: {d.lead_name || '—'} · {toFa(d.member_count)} کارشناس
                  {d.description && ` · ${d.description}`}
                </p>
              </div>
              <Button type="button" size="sm" variant="ghost" iconStart={<Users size={14} />}
                onClick={() => setOpenMembers(openMembers === d.id ? null : d.id)}>
                کارشناسان
              </Button>
              {canEdit && (
                <>
                  <Button type="button" size="sm" variant="ghost" aria-label="ویرایش" onClick={() => startEdit(d)}><Pencil size={14} /></Button>
                  <Button type="button" size="sm" variant="ghost" aria-label="حذف"
                    onClick={async () => { if (await confirmDelete(d.name)) run(() => deleteDepartmentAction(tenantId, d.id), 'واحد حذف شد'); }}>
                    <Trash2 size={14} />
                  </Button>
                </>
              )}
            </div>
            {openMembers === d.id && (
              <DepartmentMembers tenantId={tenantId} departmentId={d.id} members={members} canEdit={canEdit} />
            )}
          </li>
        ))}
        {items.length === 0 && <li className="py-3 text-sm text-[var(--text-tertiary)]">هنوز واحدی تعریف نشده است.</li>}
      </ul>
    </FormSection>
  );
}

/** کارشناسان یک واحد — با باز شدن بارگذاری می‌شوند تا صفحه سنگین نشود */
function DepartmentMembers({ tenantId, departmentId, members, canEdit }: {
  tenantId: string; departmentId: string; members: Member[]; canEdit: boolean;
}) {
  const [list, setList] = useState<TicketDepartmentMember[] | null>(null);
  const [adding, setAdding] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const reload = useCallback(() => start(async () => {
    const r = await listDepartmentMembersAction(tenantId, departmentId);
    if (r.status === 'success') setList(r.data);
    else setErr(r.message);
  }), [tenantId, departmentId]);

  useEffect(() => { reload(); }, [reload]);

  const ids = new Set((list ?? []).map((m) => m.user_id));

  return (
    <div className="mt-2 rounded-md bg-[var(--bg-secondary)] p-2.5 ps-8">
      {err && <p className="text-xs text-[var(--danger)]">{err}</p>}
      {list === null ? (
        <p className="text-xs text-[var(--text-tertiary)]">در حال بارگذاری…</p>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          {list.map((m) => (
            <span key={m.user_id} className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2.5 py-1 text-xs">
              {m.user_name}
              {canEdit && (
                <button type="button" aria-label="حذف" className="text-[var(--text-tertiary)] hover:text-[var(--danger)]"
                  onClick={() => start(async () => {
                    const r = await removeDepartmentMemberAction(tenantId, departmentId, m.user_id);
                    if (r.status === 'success') reload(); else setErr(r.message);
                  })}>
                  <X size={11} />
                </button>
              )}
            </span>
          ))}
          {list.length === 0 && <span className="text-xs text-[var(--text-tertiary)]">کارشناسی عضو نیست.</span>}
          {canEdit && (
            <span className="flex items-center gap-1">
              <Select value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="افزودن کارشناس" wrapperClassName="w-44">
                <option value="">افزودن کارشناس…</option>
                {members.filter((m) => !ids.has(m.user_id)).map((m) => <option key={m.user_id} value={m.user_id}>{m.full_name}</option>)}
              </Select>
              <Button type="button" size="sm" variant="secondary" disabled={!adding || pending}
                onClick={() => start(async () => {
                  const r = await addDepartmentMemberAction(tenantId, departmentId, adding);
                  if (r.status === 'success') { setAdding(''); reload(); } else setErr(r.message);
                })}>
                <Plus size={14} />
              </Button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ── دسته‌ها ──────────────────────────────────────────────────────

function CategoriesSection({ tenantId, canEdit, pending, items, departments, run, confirmDelete }:
  SectionProps<TicketCategory> & { departments: TicketDepartment[] }) {
  const empty = { code: '', name: '', description: '', department_id: '' };
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState(empty);

  const startEdit = (c?: TicketCategory) => {
    setEditing(c ? c.id : 'new');
    setForm(c ? { code: c.code, name: c.name, description: c.description, department_id: c.department_id ?? '' } : empty);
  };

  const save = () => {
    const input = { ...form, department_id: form.department_id || null };
    run(
      () => (editing === 'new'
        ? createTicketCategoryAction(tenantId, input)
        : updateTicketCategoryAction(tenantId, editing!, input)),
      'دسته ذخیره شد',
      () => setEditing(null),
    );
  };

  return (
    <FormSection
      title="دسته‌بندی موضوعی"
      description="کاربر هنگام ثبت تیکت دسته را انتخاب می‌کند و تیکت خودکار به واحد آن دسته می‌رود."
      actions={canEdit && editing === null ? (
        <Button type="button" size="sm" variant="secondary" iconStart={<Plus size={14} />} onClick={() => startEdit()}>دسته‌ی جدید</Button>
      ) : undefined}
    >
      {editing !== null && (
        <div className="grid gap-2 rounded-lg border border-dashed border-[var(--border-primary)] p-3 md:grid-cols-4">
          <FormField label="کد" required>
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} disabled={editing !== 'new'} dir="ltr" placeholder="billing" />
          </FormField>
          <FormField label="نام" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </FormField>
          <FormField label="واحد پیش‌فرض">
            <Select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
              <option value="">— ندارد —</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </FormField>
          <FormField label="توضیح">
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          <div className="flex gap-2 md:col-span-4">
            <Button type="button" size="sm" loading={pending} onClick={save}>ذخیره</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>انصراف</Button>
          </div>
        </div>
      )}

      <ul className="divide-y divide-[var(--border-primary)]">
        {items.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 py-2.5">
            <Tags size={16} className="text-[var(--text-tertiary)]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {c.name}
                <span className="ms-2 font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{c.code}</span>
                {!c.is_active && <Badge size="sm" className="ms-2">غیرفعال</Badge>}
              </p>
              <p className="text-xs text-[var(--text-tertiary)]">واحد: {c.department_name || '—'}</p>
            </div>
            {canEdit && (
              <>
                <Button type="button" size="sm" variant="ghost" aria-label="ویرایش" onClick={() => startEdit(c)}><Pencil size={14} /></Button>
                <Button type="button" size="sm" variant="ghost" aria-label="حذف"
                  onClick={async () => { if (await confirmDelete(c.name)) run(() => deleteTicketCategoryAction(tenantId, c.id), 'دسته حذف شد'); }}>
                  <Trash2 size={14} />
                </Button>
              </>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="py-3 text-sm text-[var(--text-tertiary)]">هنوز دسته‌ای تعریف نشده است.</li>}
      </ul>
    </FormSection>
  );
}

// ── SLA ──────────────────────────────────────────────────────────

function SLASection({ tenantId, canEdit, pending, items, categories, run, confirmDelete }:
  SectionProps<TicketSLAPolicy> & { categories: TicketCategory[] }) {
  const empty = { name: '', category_id: '', priority: '', first_response_hours: '4', resolution_hours: '24' };
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState(empty);

  const startEdit = (p?: TicketSLAPolicy) => {
    setEditing(p ? p.id : 'new');
    setForm(p ? {
      name: p.name, category_id: p.category_id ?? '', priority: p.priority ?? '',
      first_response_hours: String(p.first_response_mins / 60),
      resolution_hours: String(p.resolution_mins / 60),
    } : empty);
  };

  const save = () => {
    const input = {
      name: form.name,
      category_id: form.category_id || null,
      priority: (form.priority || null) as TicketPriority | null,
      // ورودی کاربر به ساعت است (خواناتر)؛ سرور دقیقه ذخیره می‌کند
      first_response_mins: Math.round(Number(form.first_response_hours) * 60),
      resolution_mins: Math.round(Number(form.resolution_hours) * 60),
    };
    run(
      () => (editing === 'new' ? createSLAAction(tenantId, input) : updateSLAAction(tenantId, editing!, input)),
      'سیاست SLA ذخیره شد',
      () => setEditing(null),
    );
  };

  return (
    <FormSection
      title="سیاست‌های SLA"
      description="دقیق‌ترین تطابق برنده است: (دسته + اولویت) ← دسته ← اولویت ← عمومی. سررسید در لحظه‌ی ثبت تیکت ثابت می‌شود."
      actions={canEdit && editing === null ? (
        <Button type="button" size="sm" variant="secondary" iconStart={<Plus size={14} />} onClick={() => startEdit()}>سیاست جدید</Button>
      ) : undefined}
    >
      {editing !== null && (
        <div className="grid gap-2 rounded-lg border border-dashed border-[var(--border-primary)] p-3 md:grid-cols-5">
          <FormField label="نام" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </FormField>
          <FormField label="دسته">
            <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">همه‌ی دسته‌ها</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </FormField>
          <FormField label="اولویت">
            <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="">همه‌ی اولویت‌ها</option>
              {(Object.keys(TICKET_PRIORITY_LABELS) as TicketPriority[]).map((p) => (
                <option key={p} value={p}>{TICKET_PRIORITY_LABELS[p].label}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="پاسخ اول (ساعت)" required>
            <Input type="text" inputMode="decimal" dir="ltr" value={form.first_response_hours}
              onChange={(e) => setForm({ ...form, first_response_hours: e.target.value.replace(/[^\d.]/g, '') })} />
          </FormField>
          <FormField label="حل (ساعت)" required>
            <Input type="text" inputMode="decimal" dir="ltr" value={form.resolution_hours}
              onChange={(e) => setForm({ ...form, resolution_hours: e.target.value.replace(/[^\d.]/g, '') })} />
          </FormField>
          <div className="flex gap-2 md:col-span-5">
            <Button type="button" size="sm" loading={pending} onClick={save}>ذخیره</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>انصراف</Button>
          </div>
        </div>
      )}

      <ul className="divide-y divide-[var(--border-primary)]">
        {items.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5">
            <AlarmClock size={16} className="text-[var(--text-tertiary)]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {p.name}
                {!p.is_active && <Badge size="sm" className="ms-2">غیرفعال</Badge>}
              </p>
              <p className="text-xs text-[var(--text-tertiary)]">
                {p.category_name || 'همه‌ی دسته‌ها'} · {p.priority ? TICKET_PRIORITY_LABELS[p.priority].label : 'همه‌ی اولویت‌ها'}
                {' · '}پاسخ اول: {formatMinutes(p.first_response_mins)} · حل: {formatMinutes(p.resolution_mins)}
              </p>
            </div>
            {canEdit && (
              <>
                <Button type="button" size="sm" variant="ghost" aria-label="ویرایش" onClick={() => startEdit(p)}><Pencil size={14} /></Button>
                <Button type="button" size="sm" variant="ghost" aria-label="حذف"
                  onClick={async () => { if (await confirmDelete(p.name)) run(() => deleteSLAAction(tenantId, p.id), 'سیاست حذف شد'); }}>
                  <Trash2 size={14} />
                </Button>
              </>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="py-3 text-sm text-[var(--text-tertiary)]">هیچ سیاستی نیست؛ تیکت‌ها سررسید نخواهند داشت.</li>}
      </ul>
    </FormSection>
  );
}
