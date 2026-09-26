'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronLeft, Lock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Alert, Button, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { toFa } from '@/lib/utils';
import {
  createLedgerAccountAction,
  deleteLedgerAccountAction,
  updateLedgerAccountAction,
} from '../actions/coa';
import {
  createTafsiliAction,
  deleteTafsiliAction,
  getMoenTafsiliTypesAction,
  listTafsilisAction,
  setMoenTafsiliTypesAction,
  updateTafsiliAction,
} from '../actions/tafsili';
import { fullTafsiliCode, type AccountTreeNode, type Tafsili, type TafsiliType } from '@/types/api';

// ════════════════════════════════════════════════════════════════════
// کدینگ چهارسطحی: گروه ← کل ← معین ← تفصیلی
//
// گروه‌ها ثابت‌اند. کل و معینِ ساخته‌ی برنامه (rsv) قابل ویرایش و حذف‌اند
// ولی فقط پس از هشدار جدی؛ خود rsv هیچ‌جا به کاربر نشان داده نمی‌شود.
// ════════════════════════════════════════════════════════════════════

type Props = { tenantId: string; tree: AccountTreeNode[]; tafsiliTypes: TafsiliType[] };

const ATR_OPTIONS: { value: 1 | 2 | 3; label: string }[] = [
  { value: 1, label: 'بدون ماهیت' },
  { value: 2, label: 'مانده بدهکار' },
  { value: 3, label: 'مانده بستانکار' },
];
const PERSON_TYPES = [11, 12, 13, 14, 15, 16];
const LEVEL_LABEL = ['گروه', 'کل', 'معین'];

/** هشدار جدی پیش از تغییر سرفصل یا تفصیلی ساخته‌ی برنامه */
async function confirmReserved(action: 'ویرایش' | 'حذف', what: string): Promise<boolean> {
  return confirmAction(
    `«${what}» توسط برنامه ساخته شده و ممکن است ماژول‌های دیگر (فروش، انبار، خزانه، …) برای ثبت خودکار سند به آن وابسته باشند. ${action} آن می‌تواند ثبت خودکار اسناد را مختل کند. آیا مطمئن هستید؟`,
    { title: `هشدار: ${action} سرفصل پیش‌فرض`, danger: true, confirmLabel: `بله، ${action} کن` },
  );
}

export function ChartOfAccountsWorkspace({ tenantId, tree, tafsiliTypes }: Props) {
  const [tab, setTab] = useState<'coa' | 'tafsili'>('coa');
  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-[var(--border-primary)]">
        {[
          { key: 'coa' as const, label: 'سرفصل‌ها (گروه، کل، معین)' },
          { key: 'tafsili' as const, label: 'تفصیلی‌ها' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm ${
              tab === t.key
                ? 'border-[var(--color-brand-600)] font-medium text-[var(--color-brand-600)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'coa' ? (
        <CoaPane tenantId={tenantId} tree={tree} tafsiliTypes={tafsiliTypes} />
      ) : (
        <TypedTafsiliPane tenantId={tenantId} tafsiliTypes={tafsiliTypes} />
      )}
    </div>
  );
}

// ── تب سرفصل‌ها ──────────────────────────────────────────────────────

function CoaPane({ tenantId, tree, tafsiliTypes }: Props) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(tree[0]?.id ?? null);
  const [creatingUnder, setCreatingUnder] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(tree.map((g) => g.id)));
  const [q, setQ] = useState('');

  const byId = useMemo(() => {
    const m = new Map<string, AccountTreeNode>();
    const walk = (n: AccountTreeNode) => {
      m.set(n.id, n);
      n.children.forEach(walk);
    };
    tree.forEach(walk);
    return m;
  }, [tree]);

  const selected = selectedId ? byId.get(selectedId) ?? null : null;

  // جست‌وجو: گره‌های مطابق + نیاکانشان
  const visible = useMemo(() => {
    const s = q.trim();
    if (!s) return null;
    const keep = new Set<string>();
    const walk = (n: AccountTreeNode, path: string[]): boolean => {
      const self = n.code.startsWith(s) || n.name.includes(s);
      const child = n.children.map((c) => walk(c, [...path, n.id])).some(Boolean);
      if (self || child) {
        keep.add(n.id);
        path.forEach((p) => keep.add(p));
      }
      return self || child;
    };
    tree.forEach((g) => walk(g, []));
    return keep;
  }, [q, tree]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const renderNode = (n: AccountTreeNode, depth: number) => {
    if (visible && !visible.has(n.id)) return null;
    const open = visible ? true : expanded.has(n.id);
    const hasKids = n.children.length > 0;
    const active = n.id === selectedId;
    return (
      <div key={n.id}>
        <button
          type="button"
          onClick={() => {
            setSelectedId(n.id);
            setCreatingUnder(null);
            if (hasKids && depth < 2) toggle(n.id);
          }}
          className={`flex w-full items-center gap-1.5 rounded-md py-1.5 pe-2 text-start text-sm ${
            active ? 'bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]' : 'hover:bg-[var(--interactive-hover)]'
          } ${n.is_active ? '' : 'opacity-50'}`}
          style={{ paddingInlineStart: `${0.5 + depth * 1.1}rem` }}
        >
          {hasKids ? (
            open ? <ChevronDown size={13} className="shrink-0" /> : <ChevronLeft size={13} className="shrink-0" />
          ) : (
            <span className="w-[13px] shrink-0" />
          )}
          <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(n.code)}</span>
          <span className={`min-w-0 truncate ${depth === 0 ? 'font-semibold' : ''}`}>{n.name}</span>
          {depth === 0 && <Lock size={11} className="ms-auto shrink-0 text-[var(--text-tertiary)]" aria-label="ثابت" />}
        </button>
        {open && hasKids && n.children.map((c) => renderNode(c, depth + 1))}
      </div>
    );
  };

  const afterChange = (selectId?: string) => {
    if (selectId) setSelectedId(selectId);
    setCreatingUnder(null);
    router.refresh();
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))]">
        <div className="border-b border-[var(--border-primary)] p-3">
          <SearchInput value={q} onChange={setQ} placeholder="جست‌وجوی کد یا شرح سرفصل…" />
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-1.5">{tree.map((g) => renderNode(g, 0))}</div>
      </div>

      <div className="min-w-0">
        {creatingUnder && byId.get(creatingUnder) ? (
          <NewAccountForm
            tenantId={tenantId}
            parent={byId.get(creatingUnder)!}
            tafsiliTypes={tafsiliTypes}
            onCancel={() => setCreatingUnder(null)}
            onCreated={(id) => {
              setExpanded((p) => new Set(p).add(creatingUnder));
              afterChange(id);
            }}
          />
        ) : selected ? (
          <AccountDetail
            key={selected.id}
            tenantId={tenantId}
            node={selected}
            parent={selected.parent_id ? byId.get(selected.parent_id) ?? null : null}
            tafsiliTypes={tafsiliTypes}
            onAddChild={() => setCreatingUnder(selected.id)}
            onChanged={() => afterChange()}
            onDeleted={() => afterChange(selected.parent_id ?? undefined)}
          />
        ) : (
          <p className="p-6 text-sm text-[var(--text-tertiary)]">یک سرفصل را از درخت انتخاب کنید.</p>
        )}
      </div>
    </div>
  );
}

/** جست‌وجوی استاندارد: همان Input برنامه، آیکن، پاک‌کردن و شمار نتایج */
function SearchInput({
  value, onChange, placeholder, count,
}: { value: string; onChange: (v: string) => void; placeholder: string; count?: number }) {
  return (
    <div className="flex items-center gap-3">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        iconStart={<Search size={16} />}
        iconEnd={
          value ? (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="پاک کردن جست‌وجو"
              className="rounded p-0.5 hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
            >
              <X size={15} />
            </button>
          ) : undefined
        }
        wrapperClassName="flex-1"
      />
      {count !== undefined && (
        <span className="shrink-0 text-xs text-[var(--text-tertiary)]">{toFa(count)} مورد</span>
      )}
    </div>
  );
}

function Panel({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] p-5">
      <div className="text-base font-semibold text-[var(--text-primary)]">{title}</div>
      {children}
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-[var(--text-secondary)]">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-[var(--text-tertiary)]">{hint}</span>}
    </label>
  );
}

function AtrSelect({ value, onChange }: { value: 1 | 2 | 3 | null; onChange: (v: 1 | 2 | 3) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ATR_OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`h-9 rounded-md border px-4 text-sm transition-colors ${
            value === o.value
              ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white'
              : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--text-tertiary)]'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** انتخاب انواع تفصیلی مجاز معین؛ «اشخاص» میان‌بر ۱۱ تا ۱۶ است */
function TafsiliTypesSelect({
  types, value, onChange,
}: { types: TafsiliType[]; value: number[]; onChange: (v: number[]) => void }) {
  const set = new Set(value);
  const allPersons = PERSON_TYPES.every((t) => set.has(t));
  const toggle = (id: number) => onChange(set.has(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() =>
          onChange(allPersons ? value.filter((v) => !PERSON_TYPES.includes(v)) : Array.from(new Set([...value, ...PERSON_TYPES])))
        }
        className={`h-9 rounded-md border px-3 text-sm transition-colors ${
          allPersons ? 'border-[var(--color-brand-600)] text-[var(--color-brand-600)]' : 'border-[var(--border-primary)] text-[var(--text-secondary)]'
        }`}
      >
        {allPersons ? '✓ ' : ''}همه‌ی اشخاص (۱۱ تا ۱۶)
      </button>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {types
          .filter((t) => t.id !== 0)
          .map((t) => (
            <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm hover:bg-[var(--interactive-hover)]">
              <input type="checkbox" checked={set.has(t.id)} onChange={() => toggle(t.id)} />
              <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(t.id)}</span>
              <span>{t.name}</span>
            </label>
          ))}
      </div>
    </div>
  );
}

function NewAccountForm({
  tenantId, parent, tafsiliTypes, onCancel, onCreated,
}: {
  tenantId: string;
  parent: AccountTreeNode;
  tafsiliTypes: TafsiliType[];
  onCancel: () => void;
  onCreated: (id: string) => void;
}) {
  const isKol = parent.level === 0;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [atr, setAtr] = useState<1 | 2 | 3 | null>(null);
  const [types, setTypes] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () => {
    setError(null);
    if (!name.trim()) return setError('شرح سرفصل را وارد کنید');
    if (isKol && !atr) return setError('ماهیت سرفصل کل را انتخاب کنید');
    start(async () => {
      const r = await createLedgerAccountAction(tenantId, {
        parent_id: parent.id,
        name: name.trim(),
        description: description.trim() || undefined,
        atr: isKol ? atr! : undefined,
        tafsili_type_ids: isKol ? undefined : types,
      });
      if (r.status === 'error') setError(r.message);
      else onCreated(r.data.id);
    });
  };

  return (
    <Panel
      title={
        <span>
          {isKol ? 'کل جدید' : 'معین جدید'}{' '}
          <span className="text-sm font-normal text-[var(--text-tertiary)]">
            زیر {LEVEL_LABEL[parent.level]} {toFa(parent.code)} — {parent.name}
          </span>
        </span>
      }
    >
      {error && <Alert variant="danger">{error}</Alert>}
      <Field label="شرح" hint={`کد به‌صورت خودکار ساخته می‌شود: ${toFa(parent.code)} + دو رقم`}>
        <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </Field>
      <Field label="توضیحات (اختیاری)">
        <Input value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      {isKol ? (
        <Field label="ماهیت">
          <AtrSelect value={atr} onChange={setAtr} />
        </Field>
      ) : (
        <Field label="انواع تفصیلی مجاز" hint="تفصیلی‌های نوع‌دارِ این انواع روی این معین قابل ثبت‌اند. تفصیلی وابسته را بعد از ساخت اضافه کنید.">
          <TafsiliTypesSelect types={tafsiliTypes} value={types} onChange={setTypes} />
        </Field>
      )}
      <div className="flex gap-2">
        <Button variant="primary" onClick={submit} loading={pending}>
          ثبت
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          انصراف
        </Button>
      </div>
    </Panel>
  );
}

function AccountDetail({
  tenantId, node, parent, tafsiliTypes, onAddChild, onChanged, onDeleted,
}: {
  tenantId: string;
  node: AccountTreeNode;
  parent: AccountTreeNode | null;
  tafsiliTypes: TafsiliType[];
  onAddChild: () => void;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const [name, setName] = useState(node.name);
  const [description, setDescription] = useState(node.description ?? '');
  const [active, setActive] = useState(node.is_active);
  const [atr, setAtr] = useState<1 | 2 | 3 | null>(node.atr);
  const [types, setTypes] = useState<number[] | null>(null);
  const [typesSaved, setTypesSaved] = useState<number[]>([]);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();

  const isGroup = node.level === 0;
  const isKol = node.level === 1;
  const isMoen = node.level === 2;

  useEffect(() => {
    if (!isMoen) return;
    getMoenTafsiliTypesAction(tenantId, node.id).then((r) => {
      if (r.status === 'success') {
        setTypes(r.data.type_ids);
        setTypesSaved(r.data.type_ids);
      }
    });
  }, [isMoen, node.id, tenantId]);

  const dirty =
    name !== node.name || description !== (node.description ?? '') || active !== node.is_active || (isKol && atr !== node.atr);
  const typesDirty = types !== null && [...types].sort().join() !== [...typesSaved].sort().join();

  const save = () =>
    start(async () => {
      setMsg(null);
      if (!name.trim()) return setMsg({ kind: 'err', text: 'شرح سرفصل را وارد کنید' });
      let confirm = false;
      if ((dirty || typesDirty) && node.rsv) {
        if (!(await confirmReserved('ویرایش', `${node.code} ${node.name}`))) return;
        confirm = true;
      }
      if (dirty) {
        const r = await updateLedgerAccountAction(tenantId, node.id, {
          name: name.trim(),
          description: description.trim(),
          is_active: active,
          atr: isKol && atr ? atr : undefined,
          confirm_reserved: confirm,
        });
        if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
      }
      if (isMoen && typesDirty && types) {
        const r = await setMoenTafsiliTypesAction(tenantId, node.id, types);
        if (r.status === 'error') return setMsg({ kind: 'err', text: r.message });
        setTypesSaved(types);
      }
      setMsg({ kind: 'ok', text: 'ذخیره شد' });
      onChanged();
    });

  const remove = () =>
    start(async () => {
      setMsg(null);
      let confirm = false;
      if (node.rsv) {
        if (!(await confirmReserved('حذف', `${node.code} ${node.name}`))) return;
        confirm = true;
      } else if (!(await confirmAction(`سرفصل «${node.code} ${node.name}» حذف شود؟`, { danger: true, confirmLabel: 'حذف' }))) {
        return;
      }
      const r = await deleteLedgerAccountAction(tenantId, node.id, confirm);
      if (r.status === 'error') setMsg({ kind: 'err', text: r.message });
      else onDeleted();
    });

  return (
    <div className="space-y-4">
      <Panel
        title={
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[var(--bg-secondary)] px-2 py-0.5 text-xs font-normal text-[var(--text-secondary)]">
              {LEVEL_LABEL[node.level]}
            </span>
            <span className="font-mono tabular-nums">{toFa(node.code)}</span>
            <span>{node.name}</span>
          </div>
        }
      >
        {parent && (
          <p className="text-xs text-[var(--text-tertiary)]">
            زیر {LEVEL_LABEL[parent.level]} {toFa(parent.code)} — {parent.name}
          </p>
        )}
        {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}

        {isGroup ? (
          <p className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
            <Lock size={14} /> گروه‌های حساب ثابت‌اند و ویرایش یا حذف نمی‌شوند.
          </p>
        ) : (
          <>
            <Field label="شرح">
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="توضیحات">
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            {isKol && (
              <Field label="ماهیت">
                <AtrSelect value={atr} onChange={setAtr} />
              </Field>
            )}
            {isMoen && (
              <Field label="انواع تفصیلی مجاز">
                {types === null ? (
                  <span className="text-xs text-[var(--text-tertiary)]">در حال بارگذاری…</span>
                ) : (
                  <TafsiliTypesSelect types={tafsiliTypes} value={types} onChange={setTypes} />
                )}
              </Field>
            )}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              فعال
            </label>
          </>
        )}

        <div className="flex flex-wrap gap-2 border-t border-[var(--border-primary)] pt-4">
          {!isGroup && (
            <Button variant="primary" onClick={save} loading={pending} disabled={!dirty && !typesDirty}>
              ذخیره
            </Button>
          )}
          {!isMoen && (
            <Button variant="secondary" iconStart={<Plus size={14} />} onClick={onAddChild} disabled={pending}>
              {isGroup ? 'کل جدید' : 'معین جدید'}
            </Button>
          )}
          {!isGroup && (
            <Button variant="ghost" iconStart={<Trash2 size={14} />} onClick={remove} disabled={pending} className="ms-auto text-[var(--danger)]">
              حذف
            </Button>
          )}
        </div>
      </Panel>

      {isMoen && <DependentTafsilis tenantId={tenantId} moen={node} />}
    </div>
  );
}

// ── تفصیلی‌های وابسته به یک معین ─────────────────────────────────────

function DependentTafsilis({ tenantId, moen }: { tenantId: string; moen: AccountTreeNode }) {
  const [items, setItems] = useState<Tafsili[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const shown = useMemo(() => {
    const f = filter.trim();
    if (!items || !f) return items;
    return items.filter((t) => t.code.includes(f) || t.name.includes(f));
  }, [items, filter]);
  const load = () =>
    listTafsilisAction(tenantId, { moenId: moen.id, limit: 500 }).then((r) =>
      r.status === 'success' ? setItems(r.data) : setError(r.message),
    );
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moen.id]);

  return (
    <Panel
      title={
        <span>
          تفصیلی‌های وابسته{' '}
          <span className="text-sm font-normal text-[var(--text-tertiary)]">فقط روی همین معین قابل ثبت‌اند</span>
        </span>
      }
    >
      {error && <Alert variant="danger">{error}</Alert>}
      {items && items.length > 5 && (
        <SearchInput value={filter} onChange={setFilter} placeholder="جست‌وجو در تفصیلی‌های این معین…" count={shown?.length} />
      )}
      <TafsiliTable
        tenantId={tenantId}
        items={shown}
        codeOf={(t) => fullTafsiliCode(moen.code, t.code)}
        onChanged={load}
        onCreate={(name) => createTafsiliAction(tenantId, { type_id: 0, moen_id: moen.id, name })}
        emptyText="تفصیلی وابسته‌ای تعریف نشده است"
      />
    </Panel>
  );
}

// ── تب تفصیلی‌های نوع‌دار ─────────────────────────────────────────────

function TypedTafsiliPane({ tenantId, tafsiliTypes }: { tenantId: string; tafsiliTypes: TafsiliType[] }) {
  const typed = tafsiliTypes.filter((t) => t.id !== 0);
  const [typeId, setTypeId] = useState<number>(typed[0]?.id ?? 11);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Tafsili[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    listTafsilisAction(tenantId, { tafsiliType: typeId, q, limit: 500 }).then((r) =>
      r.status === 'success' ? setItems(r.data) : setError(r.message),
    );
  useEffect(() => {
    setItems(null);
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeId, q]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,14rem)_1fr]">
      <div className="rounded-xl border border-[var(--border-primary)] p-1.5">
        {typed.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTypeId(t.id)}
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-start text-sm ${
              t.id === typeId ? 'bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]' : 'hover:bg-[var(--interactive-hover)]'
            }`}
          >
            <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(t.id)}</span>
            {t.name}
          </button>
        ))}
      </div>
      <Panel title={typed.find((t) => t.id === typeId)?.name}>
        <SearchInput
          value={q}
          onChange={setQ}
          placeholder="جست‌وجوی کد یا شرح تفصیلی…"
          count={items?.length}
        />
        {error && <Alert variant="danger">{error}</Alert>}
        <TafsiliTable
          tenantId={tenantId}
          items={items}
          codeOf={(t) => t.code}
          onChanged={load}
          onCreate={(name) => createTafsiliAction(tenantId, { type_id: typeId, name })}
          emptyText="تفصیلی‌ای از این نوع تعریف نشده است"
        />
      </Panel>
    </div>
  );
}

// ── جدول مشترک تفصیلی: فهرست، افزودن، ویرایش درجا، حذف ─────────────────

function TafsiliTable({
  tenantId, items, codeOf, onChanged, onCreate, emptyText,
}: {
  tenantId: string;
  items: Tafsili[] | null;
  codeOf: (t: Tafsili) => string;
  onChanged: () => void;
  onCreate: (name: string) => ReturnType<typeof createTafsiliAction>;
  emptyText: string;
}) {
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string; active: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const add = () =>
    start(async () => {
      setError(null);
      if (!newName.trim()) return;
      const r = await onCreate(newName.trim());
      if (r.status === 'error') return setError(r.message);
      setNewName('');
      onChanged();
    });

  const saveEdit = (t: Tafsili) =>
    start(async () => {
      if (!editing) return;
      setError(null);
      if (t.rsv && !(await confirmReserved('ویرایش', `${codeOf(t)} ${t.name}`))) return;
      const r = await updateTafsiliAction(tenantId, t.id, { name: editing.name.trim(), is_active: editing.active });
      if (r.status === 'error') return setError(r.message);
      setEditing(null);
      onChanged();
    });

  const remove = (t: Tafsili) =>
    start(async () => {
      setError(null);
      const ok = t.rsv
        ? await confirmReserved('حذف', `${codeOf(t)} ${t.name}`)
        : await confirmAction(`تفصیلی «${codeOf(t)} ${t.name}» حذف شود؟`, { danger: true, confirmLabel: 'حذف' });
      if (!ok) return;
      const r = await deleteTafsiliAction(tenantId, t.id);
      if (r.status === 'error') return setError(r.message);
      onChanged();
    });

  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex gap-2">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder="شرح تفصیلی جدید — کد خودکار"
        />
        <Button variant="secondary" iconStart={<Plus size={14} />} onClick={add} loading={pending} disabled={!newName.trim()}>
          افزودن
        </Button>
      </div>
      {items === null ? (
        <p className="text-xs text-[var(--text-tertiary)]">در حال بارگذاری…</p>
      ) : items.length === 0 ? (
        <p className="py-4 text-center text-sm text-[var(--text-tertiary)]">{emptyText}</p>
      ) : (
        <div className="divide-y divide-[var(--border-primary)] rounded-lg border border-[var(--border-primary)]">
          {items.map((t) =>
            editing?.id === t.id ? (
              <div key={t.id} className="flex items-center gap-2 px-3 py-2">
                <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(codeOf(t))}</span>
                <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus />
                <label className="flex shrink-0 items-center gap-1 text-xs">
                  <input type="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
                  فعال
                </label>
                <Button size="sm" variant="primary" onClick={() => saveEdit(t)} loading={pending}>
                  ذخیره
                </Button>
                <button type="button" onClick={() => setEditing(null)} aria-label="انصراف" className="text-[var(--text-tertiary)]">
                  <X size={15} />
                </button>
              </div>
            ) : (
              <div key={t.id} className={`group flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-secondary)]/60 ${t.is_active ? '' : 'opacity-50'}`}>
                <span className="w-36 shrink-0 font-mono text-[13px] tabular-nums text-[var(--text-secondary)]">{toFa(codeOf(t))}</span>
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <div className="flex shrink-0 gap-0.5 opacity-40 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button
                    type="button"
                    aria-label="ویرایش"
                    onClick={() => setEditing({ id: t.id, name: t.name, active: t.is_active })}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                    title="ویرایش"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label="حذف"
                    onClick={() => remove(t)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)]"
                    title="حذف"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
