'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Search } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { getAccountTreeAction } from '@/features/accounting/actions';
import { createLedgerAccountAction } from '../actions/coa';
import { listTafsiliTypesAction } from '../actions/tafsili';
import { toFa } from '@/lib/utils';
import type { AccountTreeNode, LedgerAccount, TafsiliType } from '@/types/api';

type Props = {
  tenantId: string;
  open: boolean;
  /** متنی که کاربر تایپ کرده بود و نتیجه نداشت — نام پیشنهادی */
  initialName?: string;
  /** کلِ ردیف سند — بر «آخرین کل استفاده‌شده» مقدم است */
  initialKolId?: string | null;
  onClose: () => void;
  onCreated: (account: LedgerAccount) => void;
};

type KolRow = { kol: AccountTreeNode; group: AccountTreeNode };

const PERSON_TYPES = [11, 12, 13, 14, 15, 16];
/** میان‌برهای رایج انواع تفصیلی؛ «اشخاص» یعنی ۱۱ تا ۱۶ */
const TYPE_PRESETS: { key: string; label: string; types: number[] }[] = [
  { key: 'none', label: 'بدون تفصیلی', types: [] },
  { key: 'persons', label: 'اشخاص', types: PERSON_TYPES },
  { key: 'bank', label: 'حساب بانکی', types: [21] },
  { key: 'cash', label: 'صندوق', types: [22] },
  { key: 'petty', label: 'تنخواه', types: [23] },
  { key: 'cost', label: 'مرکز هزینه', types: [31, 32, 33] },
  { key: 'project', label: 'پروژه', types: [51] },
];

const lastKolKey = (tenantId: string) => `rekar:quick-account:last-kol:${tenantId}`;

/**
 * QuickAccountDialog — ساخت معین بدون ترک فرم سند.
 *
 * حسابدار وسط زدن سند می‌بیند معینی که لازم دارد تعریف نشده. به‌جای رها
 * کردن فرم، همین‌جا معین را زیر یک «کل» می‌سازد و مستقیم به همان ردیف
 * برمی‌گردد:
 *   - نام از همان جست‌وجوی بی‌نتیجه پر شده
 *   - همه‌ی کل‌ها دسته‌بندی‌شده زیر گروهشان، با فیلتر؛ آخرین کلِ استفاده‌شده
 *     از پیش انتخاب شده
 *   - انواع تفصیلی مجاز با یک کلیک (اشخاص، بانک، صندوق، …)
 *   - کد خودکار؛ کاملاً با صفحه‌کلید: ↑↓ برای کل، Enter برای ساخت
 */
export function QuickAccountDialog({ tenantId, open, initialName = '', initialKolId, onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [filter, setFilter] = useState('');
  const [rows, setRows] = useState<KolRow[] | null>(null);
  const [kolId, setKolId] = useState<string | null>(null);
  const [preset, setPreset] = useState('none');
  const [typeNames, setTypeNames] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // بازنشانی و بارگذاری هنگام باز شدن
  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setFilter('');
    setPreset('none');
    setError(null);
    setTimeout(() => nameRef.current?.focus(), 60);
    getAccountTreeAction(tenantId).then((r) => {
      if (r.status !== 'success') return setError(r.message ?? 'دریافت سرفصل‌ها ناموفق بود');
      const list: KolRow[] = [];
      for (const g of r.data) for (const k of g.children) if (k.level === 1 && k.is_active) list.push({ kol: k, group: g });
      setRows(list);
      let last: string | null = null;
      try {
        last = window.localStorage.getItem(lastKolKey(tenantId));
      } catch {
        /* */
      }
      const pre = initialKolId ?? last;
      setKolId(list.some((x) => x.kol.id === pre) ? pre : null);
    });
    listTafsiliTypesAction(tenantId).then((r) => {
      if (r.status === 'success') setTypeNames(Object.fromEntries(r.data.map((t: TafsiliType) => [t.id, t.name])));
    });
  }, [open, initialName, initialKolId, tenantId]);

  const shown = useMemo(() => {
    const f = filter.trim();
    if (!rows) return [];
    return f ? rows.filter((x) => x.kol.code.startsWith(f) || x.kol.name.includes(f) || x.group.name.includes(f)) : rows;
  }, [rows, filter]);

  const selected = rows?.find((x) => x.kol.id === kolId) ?? null;

  // کل انتخاب‌شده همیشه در دید
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [kolId, shown.length]);

  const move = (delta: number) => {
    if (shown.length === 0) return;
    const i = shown.findIndex((x) => x.kol.id === kolId);
    const next = i < 0 ? 0 : Math.min(Math.max(i + delta, 0), shown.length - 1);
    setKolId(shown[next].kol.id);
  };

  // kolOverride: برای دوبار کلیک که state هنوز به‌روز نشده
  const submit = async (kolOverride?: KolRow) => {
    const target = kolOverride ?? selected;
    const n = name.trim();
    if (!n) {
      setError('شرح معین را وارد کنید');
      nameRef.current?.focus();
      return;
    }
    if (!target) return setError('سرفصل کل را انتخاب کنید');
    setSaving(true);
    setError(null);
    try {
      const r = await createLedgerAccountAction(tenantId, {
        parent_id: target.kol.id,
        name: n,
        tafsili_type_ids: TYPE_PRESETS.find((p) => p.key === preset)?.types ?? [],
      });
      if (r.status === 'error') return setError(r.message);
      try {
        window.localStorage.setItem(lastKolKey(tenantId), target.kol.id);
      } catch {
        /* */
      }
      onCreated(r.data);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  // ↑↓ کل را عوض می‌کند و Enter می‌سازد — از هر فیلدی
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter') {
      // Enter روی یک دکمه (انصراف، میان‌برهای تفصیلی) کار خود آن دکمه را بکند
      if ((e.target as HTMLElement).closest('button')) return;
      e.preventDefault();
      void submit();
    }
  };

  let lastGroup = '';
  return (
    <Modal open={open} onClose={onClose} title="ساخت معین جدید">
      <div className="space-y-4" onKeyDown={keys}>
        {error && <Alert variant="danger">{error}</Alert>}

        <FormField label="شرح معین" required htmlFor="qa_name">
          <Input id="qa_name" ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً هزینه اینترنت" />
        </FormField>

        <FormField label="زیرمجموعه‌ی کدام کل؟" required htmlFor="qa_filter">
          <div className="overflow-hidden rounded-md border border-[var(--border-primary)]">
            <div className="border-b border-[var(--border-primary)] p-2">
              <Input
                id="qa_filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="فیلتر با کد یا نام…"
                iconStart={<Search size={16} />}
                autoComplete="off"
              />
            </div>
            <div ref={listRef} className="max-h-56 overflow-y-auto py-1" role="listbox" aria-label="سرفصل‌های کل">
              {rows === null ? (
                <div className="flex items-center justify-center gap-2 p-4 text-sm text-[var(--text-tertiary)]">
                  <Loader2 size={15} className="animate-spin" /> در حال بارگذاری…
                </div>
              ) : shown.length === 0 ? (
                <div className="p-4 text-center text-sm text-[var(--text-tertiary)]">کلی با این عبارت پیدا نشد</div>
              ) : (
                shown.map(({ kol, group }) => {
                  const header = group.id !== lastGroup;
                  lastGroup = group.id;
                  const on = kol.id === kolId;
                  return (
                    <div key={kol.id}>
                      {header && (
                        <div className="px-3 pb-1 pt-2 text-[11px] font-medium text-[var(--text-tertiary)]">
                          {toFa(group.code)} — {group.name}
                        </div>
                      )}
                      <button
                        type="button"
                        role="option"
                        aria-selected={on}
                        data-selected={on}
                        tabIndex={-1}
                        onClick={() => setKolId(kol.id)}
                        onDoubleClick={() => {
                          setKolId(kol.id);
                          void submit({ kol, group });
                        }}
                        className={`flex w-full items-center gap-3 px-3 py-2 text-start text-sm ${
                          on ? 'bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]' : 'hover:bg-[var(--bg-secondary)]'
                        }`}
                      >
                        <span className="w-10 shrink-0 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{toFa(kol.code)}</span>
                        <span className="min-w-0 flex-1 truncate">{kol.name}</span>
                        {on && <Check size={15} className="shrink-0" />}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </FormField>

        <FormField label="تفصیلی‌های مجاز روی این معین">
          <div className="flex flex-wrap gap-1.5">
            {TYPE_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPreset(p.key)}
                title={p.types.map((t) => typeNames[t]).filter(Boolean).join('، ')}
                className={`h-9 rounded-md border px-3 text-sm transition-colors ${
                  preset === p.key
                    ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </FormField>

        <div className="flex items-center gap-2 border-t border-[var(--border-primary)] pt-4">
          <span className="me-auto text-xs text-[var(--text-tertiary)]">
            {selected ? `کد خودکار زیر ${toFa(selected.kol.code)} ساخته می‌شود` : 'یک کل را انتخاب کنید'} · Enter برای ساخت
          </span>
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            انصراف
          </Button>
          <Button type="button" variant="primary" onClick={() => void submit()} loading={saving} disabled={!selected}>
            ساخت و انتخاب
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/** Modal — پوشش ساده‌ی مودال برای دیالوگ‌های داخل فرم */
function Modal({
  open, onClose, title, children,
}: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-primary)] p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
        {children}
      </div>
    </div>
  );
}
