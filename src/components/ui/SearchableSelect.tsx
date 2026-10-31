'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { focusNextFormInput } from '@/components/keyboard/focusNextFormInput';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';

export type SearchableOption = { id: string; name: string; hint?: string };

const norm = (s: string) => s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').trim().toLowerCase();

type Props = {
  id?: string;
  options: SearchableOption[];
  value: string | null;
  onChange: (id: string | null, option: SearchableOption | null) => void;
  placeholder?: string;
  disabled?: boolean;
  advanceOnEnter?: boolean;
  loading?: boolean;
  /** جست‌وجوی سرور (فهرست‌های بزرگ)؛ بدون آن، فیلتر محلی */
  onSearch?: (q: string) => void;
  /** برچسب گزینه‌ی انتخاب‌شده وقتی هنوز در options نیست (ویرایش) */
  selectedLabel?: string;
  'aria-label'?: string;
};

type Pos = { top: number; left: number; width: number; up: boolean };

/**
 * انتخاب‌گر قابل جست‌وجو (combobox): تایپ برای فیلتر، ↑↓ برای حرکت، Enter برای انتخاب، Esc برای بستن.
 * فهرست در portal با جایگاه ثابت باز می‌شود تا داخل جدول/ظرف دارای overflow (مثل ردیف‌های فاکتور)
 * بریده نشود. با جست‌وجوی سرور، فهرست اولیه هنگام فوکوس گرفته می‌شود.
 */
export function SearchableSelect({ id, options, value, onChange, placeholder = 'انتخاب کنید', disabled, loading, onSearch, selectedLabel, advanceOnEnter = false, ...aria }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [searching, setSearching] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.id === value) ?? (value && selectedLabel ? { id: value, name: selectedLabel } : null);
  const filtered = useMemo(() => {
    if (onSearch || !q) return options;
    const n = norm(q);
    return options.filter((o) => norm(o.name).includes(n) || (o.hint && norm(o.hint).includes(n)));
  }, [options, q, onSearch]);

  useEffect(() => { setSearching(false); }, [options]); // نتیجه‌ی جست‌وجو رسید
  useEffect(() => { // پاسخی نیامد (خطا) ← نشانگر جست‌وجو بسته شود
    if (!searching) return;
    const t = setTimeout(() => setSearching(false), 8000);
    return () => clearTimeout(t);
  }, [searching]);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || list.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  useEffect(() => { setActive(0); }, [q, open]);

  // جایگاه فهرست نسبت به ورودی (پایین، یا بالا اگر جا نیست)؛ با اسکرول و تغییر اندازه به‌روز
  const place = useCallback(() => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < 220 && r.top > below;
    setPos({ top: up ? r.top - 4 : r.bottom + 4, left: r.left, width: Math.max(r.width, 288), up });
  }, []);
  useLayoutEffect(() => {
    if (!open) return;
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
  }, [open, place]);

  const search = (text: string) => {
    if (!onSearch) return;
    setSearching(true);
    onSearch(text);
  };
  const openList = () => {
    if (open) return;
    setOpen(true);
    if (onSearch && options.length === 0 && !q) search(''); // فهرست اولیه
  };
  const pick = (o: SearchableOption | null) => {
    onChange(o?.id ?? null, o);
    setOpen(false);
    setQ('');
  };
  const busy = loading || searching;

  return (
    <div ref={box} className="relative">
      <div className={`flex h-10 items-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ${disabled ? 'opacity-50' : ''}`}>
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={aria['aria-label']}
          disabled={disabled}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
          placeholder={selected ? selected.name : placeholder}
          title={selected?.name}
          value={open ? q : selected?.name ?? ''}
          onFocus={openList}
          onClick={openList}
          onChange={(e) => { setQ(e.target.value); setOpen(true); search(e.target.value); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); openList(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (busy) return;
              if (open && filtered[active]) pick(filtered[active]);
              else if (open && q) return;
              if (advanceOnEnter) focusNextFormInput(e.currentTarget);
            }
            else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); setQ(''); }
          }}
        />
        {selected && !disabled && (
          <button type="button" tabIndex={-1} aria-label="پاک کردن" className="px-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]" onClick={() => pick(null)}>
            <X size={14} />
          </button>
        )}
        <button type="button" tabIndex={-1} disabled={disabled} aria-label={`باز کردن ${aria['aria-label'] ?? 'فهرست'}`}
          className="px-2 text-[var(--text-tertiary)]" onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const input = box.current?.querySelector('input');
            if (input && document.activeElement !== input) input.focus();
            else openList();
          }}>
          <ChevronDown size={14} />
        </button>
      </div>
      {open && !disabled && pos && typeof document !== 'undefined' && createPortal(
        <ul ref={list} id={listId} role="listbox" dir="rtl"
          style={{ position: 'fixed', left: pos.left, width: pos.width, ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }) }}
          className="z-[1000] max-h-64 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] py-1 text-sm shadow-lg">
          {busy && <li className="px-3 py-2 text-[var(--text-tertiary)]">در حال جست‌وجو…</li>}
          {!busy && filtered.length === 0 && <li className="px-3 py-2 text-[var(--text-tertiary)]">موردی یافت نشد</li>}
          {filtered.map((o, i) => (
            <li key={o.id} role="option" aria-selected={o.id === value}
              className={`flex cursor-pointer items-baseline justify-between gap-3 px-3 py-1.5 ${i === active ? 'bg-[var(--bg-secondary)]' : ''} ${o.id === value ? 'font-medium' : ''}`}
              onMouseEnter={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); pick(o); }}>
              <span className="min-w-0 flex-1 text-[var(--text-primary)]">{o.name}</span>
              {o.hint && <span className="shrink-0 text-xs text-[var(--text-tertiary)]" dir="auto">{o.hint}</span>}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </div>
  );
}
