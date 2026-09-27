'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { getAccountTreeAction } from '../actions';
import type { AccountTreeNode } from '@/types/api';

const faDigits = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const toEn = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

// ════════════════════════════════════════════════════════════════════
// نمایه‌ی کدینگ برای فرم سند
//
// کدینگ یک‌بار با باز شدن فرم خوانده می‌شود (حدود ۱۷۰ سرفصل) و فیلتر کل
// و معین آنی و بدون درخواست شبکه برای هر حرف انجام می‌شود.
// ════════════════════════════════════════════════════════════════════

export type ChartIndex = {
  ready: boolean;
  kols: { kol: AccountTreeNode; group: AccountTreeNode }[];
  moensOf: (kolId: string) => AccountTreeNode[];
  moenByCode: (code: string) => AccountTreeNode | undefined;
  byId: (id: string) => AccountTreeNode | undefined;
  reload: () => void;
};

export function useChartIndex(tenantId: string): ChartIndex {
  const [tree, setTree] = useState<AccountTreeNode[] | null>(null);
  const load = useCallback(() => {
    getAccountTreeAction(tenantId).then((r) => r.status === 'success' && setTree(r.data));
  }, [tenantId]);
  useEffect(load, [load]);

  return useMemo(() => {
    const kols: ChartIndex['kols'] = [];
    const moens = new Map<string, AccountTreeNode[]>();
    const byCode = new Map<string, AccountTreeNode>();
    const byId = new Map<string, AccountTreeNode>();
    for (const g of tree ?? []) {
      byId.set(g.id, g);
      for (const k of g.children) {
        byId.set(k.id, k);
        if (k.level !== 1 || !k.is_active) continue;
        kols.push({ kol: k, group: g });
        const list = k.children.filter((m) => m.is_postable && m.is_active);
        moens.set(k.id, list);
        for (const m of k.children) {
          byId.set(m.id, m);
          byCode.set(m.code, m);
        }
      }
    }
    return {
      ready: tree !== null,
      kols,
      moensOf: (id) => moens.get(id) ?? [],
      moenByCode: (c) => byCode.get(c),
      byId: (id) => byId.get(id),
      reload: load,
    };
  }, [tree, load]);
}

// ── ورودی انتخاب از فهرست محلی ─────────────────────────────────────

type Option = { id: string; code: string; name: string; hint?: string };

type ComboProps = {
  options: Option[];
  value: string | null;
  onChange: (id: string) => void;
  placeholder: string;
  disabled?: boolean;
  /** بعد از انتخاب — فوکوس به خانه‌ی بعد */
  onSelectComplete?: () => void;
  /** پیش از هر چیز، Enter روی متن تایپ‌شده؛ true = رسیدگی شد */
  onQueryEnter?: (q: string) => boolean;
  /** ساخت وقتی نتیجه‌ای نیست */
  createLabel?: (q: string) => string;
  onCreate?: (q: string) => void;
  invalid?: boolean;
  ariaLabel: string;
};

function LocalCombo({
  options, value, onChange, placeholder, disabled, onSelectComplete, onQueryEnter,
  createLabel, onCreate, invalid, ariaLabel,
}: ComboProps) {
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(false);
  const [hi, setHi] = useState(0);
  // Enter فقط وقتی انتخاب می‌کند که کاربر تایپ کرده یا با فلش حرکت کرده —
  // نه وقتی با Tab وارد خانه‌ی خالی شده و Enter زده تا رد شود
  const [navigated, setNavigated] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.id === value) ?? null;
  const shown = useMemo(() => {
    const s = toEn(q.trim());
    if (!s) return options;
    return options.filter((o) => o.code.startsWith(s) || o.name.includes(q.trim()));
  }, [options, q]);
  const canCreate = !!onCreate && q.trim() !== '' && shown.length === 0;
  const total = shown.length + (canCreate ? 1 : 0);

  const place = useCallback(() => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(r.width, 300);
    const below = window.innerHeight - r.bottom > 300;
    setPos({ top: below ? r.bottom + 4 : r.top - 304, left: Math.max(8, r.right - width), width });
  }, []);

  useEffect(() => {
    if (!editing) return;
    place();
    const onScroll = () => place();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [editing, place]);

  // گزینه‌ی انتخاب‌شده یا فعلی در دید
  useEffect(() => {
    if (!editing) return;
    const i = selected ? shown.findIndex((o) => o.id === selected.id) : -1;
    setHi(q ? 0 : Math.max(i, 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, q]);

  const choose = (o: Option) => {
    onChange(o.id);
    setNavigated(false);
    setQ('');
    setEditing(false);
    onSelectComplete?.();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const stop = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (e.key === 'ArrowDown') {
      stop();
      setNavigated(true);
      if (!editing) setEditing(true);
      else setHi((h) => Math.min(h + 1, Math.max(total - 1, 0)));
    } else if (e.key === 'ArrowUp' && editing) {
      stop();
      setNavigated(true);
      setHi((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      if (q.trim() && onQueryEnter?.(q.trim())) {
        stop();
        setQ('');
        setEditing(false);
        return;
      }
      if (editing && hi < shown.length && (q.trim() || navigated)) {
        stop();
        choose(shown[hi]);
      } else if (editing && canCreate && hi === shown.length) {
        stop();
        setEditing(false);
        onCreate?.(q.trim());
      } else if (editing && !q.trim() && selected) {
        // مقدار قبلی دست‌نخورده — Enter به خانه‌ی بعد برود
        setEditing(false);
      }
    } else if (e.key === 'Escape' && editing) {
      stop();
      setQ('');
      setEditing(false);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && q !== '') {
      e.stopPropagation(); // حرکت مکان‌نما داخل متن
    }
  };

  return (
    <div ref={boxRef} className="relative">
      <input
        ref={inputRef}
        value={editing ? q : selected ? `${faDigits(selected.code)} — ${selected.name}` : ''}
        onChange={(e) => {
          setQ(e.target.value);
          setEditing(true);
        }}
        onFocus={() => setEditing(true)}
        onBlur={() => {
          setEditing(false);
          setNavigated(false);
          setQ('');
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={ariaLabel}
        autoComplete="off"
        className={`h-10 w-full truncate rounded-md border bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] outline-none transition-all duration-150 placeholder:text-[var(--text-tertiary)] disabled:cursor-not-allowed disabled:bg-[var(--bg-secondary)]/50 ${
          invalid
            ? 'border-[var(--danger)] focus:ring-2 focus:ring-[var(--danger)]/20'
            : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)] focus:border-[var(--color-brand-500)] focus:ring-2 focus:ring-[var(--color-brand-500)]/15'
        }`}
      />
      {editing && pos && !disabled && (
        <div
          className="fixed z-50 max-h-72 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-1 shadow-lg"
          style={{ top: pos.top, left: pos.left, width: pos.width }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {shown.length === 0 && !canCreate && (
            <div className="p-4 text-center text-sm text-[var(--text-tertiary)]">موردی پیدا نشد</div>
          )}
          {shown.map((o, i) => (
            <button
              key={o.id}
              type="button"
              tabIndex={-1}
              onMouseEnter={() => setHi(i)}
              onClick={() => choose(o)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-start text-sm ${
                i === hi ? 'bg-[var(--bg-secondary)]' : 'hover:bg-[var(--bg-secondary)]'
              } ${o.id === value ? 'font-medium text-[var(--color-brand-600)]' : ''}`}
            >
              <span className="w-12 shrink-0 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">{faDigits(o.code)}</span>
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              {o.hint && <span className="shrink-0 text-[11px] text-[var(--text-tertiary)]">{o.hint}</span>}
            </button>
          ))}
          {canCreate && (
            <button
              type="button"
              tabIndex={-1}
              onMouseEnter={() => setHi(shown.length)}
              onClick={() => {
                setEditing(false);
                onCreate?.(q.trim());
              }}
              className={`flex w-full items-center gap-2.5 border-t border-[var(--border-primary)] px-3 py-2.5 text-start text-sm text-[var(--color-brand-600)] ${
                hi === shown.length ? 'bg-[var(--color-brand-500)]/10' : 'hover:bg-[var(--color-brand-500)]/10'
              }`}
            >
              <Plus size={15} className="shrink-0" />
              <span className="min-w-0 truncate">{createLabel?.(q.trim())}</span>
              <kbd className="ms-auto rounded border border-[var(--border-primary)] px-1.5 text-[10px] text-[var(--text-tertiary)]">Enter</kbd>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── کل ─────────────────────────────────────────────────────────────

export function KolPicker({
  index, value, onChange, onMoenShortcut, onSelectComplete, invalid,
}: {
  index: ChartIndex;
  value: string | null;
  onChange: (kolId: string) => void;
  /** میان‌بر: کد کامل معین در ورودی کل → کل و معین هر دو */
  onMoenShortcut: (moen: AccountTreeNode) => void;
  onSelectComplete?: () => void;
  invalid?: boolean;
}) {
  const options = useMemo(
    () => index.kols.map(({ kol, group }) => ({ id: kol.id, code: kol.code, name: kol.name, hint: group.name })),
    [index.kols],
  );
  return (
    <LocalCombo
      options={options}
      value={value}
      onChange={onChange}
      onSelectComplete={onSelectComplete}
      onQueryEnter={(q) => {
        const code = toEn(q);
        if (!/^\d{5}$/.test(code)) return false;
        const m = index.moenByCode(code);
        if (!m || !m.is_postable) return false;
        onMoenShortcut(m);
        return true;
      }}
      placeholder={index.ready ? 'کل' : 'در حال بارگذاری…'}
      disabled={!index.ready}
      invalid={invalid}
      ariaLabel="سرفصل کل — یا کد کامل معین"
    />
  );
}

// ── معین ───────────────────────────────────────────────────────────

export function MoenPicker({
  index, kolId, value, onChange, onSelectComplete, onCreate, invalid,
}: {
  index: ChartIndex;
  kolId: string | null;
  value: string | null;
  onChange: (moen: AccountTreeNode) => void;
  onSelectComplete?: () => void;
  onCreate?: (name: string) => void;
  invalid?: boolean;
}) {
  const moens = kolId ? index.moensOf(kolId) : [];
  const options = useMemo(() => moens.map((m) => ({ id: m.id, code: m.code, name: m.name })), [moens]);
  return (
    <LocalCombo
      options={options}
      value={value}
      onChange={(id) => {
        const m = moens.find((x) => x.id === id);
        if (m) onChange(m);
      }}
      onSelectComplete={onSelectComplete}
      placeholder={kolId ? 'معین' : 'ابتدا کل'}
      disabled={!kolId}
      invalid={invalid}
      createLabel={(q) => `ساخت معین «${q}»`}
      onCreate={onCreate}
      ariaLabel="سرفصل معین"
    />
  );
}
