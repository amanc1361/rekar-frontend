'use client';

// اجزای مشترک رابط دارایی ثابت (فرم‌ها صفحه‌کلیدمحورند: رفتار Enter/ارقام/میان‌برها سراسری است)

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { SearchableSelect } from '@/components/ui';
import type { SearchableOption } from '@/components/ui/SearchableSelect';
import { searchDetailsAction } from '../actions';

export { money, apiDate, todayISO } from './format';

export function FADialog({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xl`}>
        <div className="flex items-center justify-between border-b border-[var(--border-secondary)] px-5 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded p-1 hover:bg-[var(--interactive-hover)]"><X size={16} /></button>
        </div>
        <div className="space-y-4 p-5">{children}</div>
      </div>
    </div>
  );
}

/** انتخاب تفصیلی حسابداری (اشخاص یا مرکز هزینه) با جست‌وجوی کد/نام سمت سرور */
export function DetailSelect({ tenantId, kind, value, label, onChange, id, placeholder }: {
  tenantId: string; kind: 'person' | 'cost_center'; value: string | null; label?: string;
  onChange: (id: string | null, name: string) => void; id?: string; placeholder?: string;
}) {
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const search = (q: string) => {
    const n = ++seq.current;
    setLoading(true);
    searchDetailsAction(tenantId, kind, q).then((r) => {
      if (n !== seq.current) return;
      setLoading(false);
      if (r.status === 'success') setOptions(r.data.map((d) => ({ id: d.id, name: d.name, hint: d.code })));
    });
  };
  useEffect(() => { search(''); }, [tenantId, kind]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <SearchableSelect id={id} options={options} value={value} loading={loading} onSearch={search} selectedLabel={label}
      placeholder={placeholder ?? (kind === 'person' ? 'جست‌وجوی طرف حساب (کد یا نام تفصیلی)…' : 'جست‌وجوی مرکز هزینه…')}
      onChange={(v, opt) => onChange(v, opt?.name ?? '')} />
  );
}

export function NativeSelect({ value, onChange, children, id, ariaLabel }: {
  value: string; onChange: (v: string) => void; children: ReactNode; id?: string; ariaLabel?: string;
}) {
  return (
    <select id={id} aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
      {children}
    </select>
  );
}

export function Info({ items }: { items: { k: string; v: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
      {items.map((it) => (
        <div key={it.k}>
          <dt className="text-xs text-[var(--text-tertiary)]">{it.k}</dt>
          <dd className="mt-0.5 font-medium">{it.v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

