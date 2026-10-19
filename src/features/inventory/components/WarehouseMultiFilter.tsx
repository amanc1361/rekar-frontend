'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Warehouse as WarehouseIcon } from 'lucide-react';
import type { Warehouse } from '@/types/api';

// ── فیلتر انبار: «همه‌ی انبارها» و سپس تک‌تک انبارها، چک‌باکسی ─────────

/** فیلتر انبار: «همه‌ی انبارها» و سپس تک‌تک انبارها، چک‌باکسی. selected خالی = همه */
export function WarehouseMultiFilter({ warehouses, selected, onChange }: { warehouses: Warehouse[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const label = selected.length === 0 ? 'همه‌ی انبارها'
    : selected.length === 1 ? warehouses.find((w) => w.id === selected[0])?.name ?? '۱ انبار'
    : `${selected.length.toLocaleString('fa-IR')} انبار`;
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm hover:bg-[var(--interactive-hover)]">
        <WarehouseIcon size={15} className="text-[var(--text-tertiary)]" /> انبار: <b>{label}</b> <ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute start-0 top-full z-30 mt-1 w-64 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-1 shadow-lg">
          <label className="flex cursor-pointer items-center gap-2 border-b border-[var(--border-primary)] px-3 py-2 text-sm font-medium hover:bg-[var(--bg-secondary)]">
            <input type="checkbox" checked={selected.length === 0} onChange={() => onChange([])} /> همه‌ی انبارها
          </label>
          <div className="max-h-64 overflow-y-auto">
            {warehouses.map((w) => (
              <label key={w.id} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--bg-secondary)]">
                <input type="checkbox" checked={selected.includes(w.id)} onChange={() => toggle(w.id)} />
                <span className="min-w-0 flex-1 truncate">{w.name}</span>
                <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{w.code}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

