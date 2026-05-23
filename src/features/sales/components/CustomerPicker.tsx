'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, User, X } from 'lucide-react';
import { cn, formatPhone, toFa } from '@/lib/utils';
import { searchCustomersAction } from '../actions';
import type { Customer } from '@/types/api';

type Props = {
  tenantId: string;
  value: Customer | null;
  onChange: (customer: Customer | null) => void;
  placeholder?: string;
  disabled?: boolean;
};

export function CustomerPicker({ tenantId, value, onChange, placeholder, disabled }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Customer[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      const result = await searchCustomersAction(tenantId, query);
      if (cancelled) return;
      if (result.status === 'success') setResults(result.data);
      setLoading(false);
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, open, tenantId]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (value) {
    return (
      <div className="flex items-center gap-2 h-11 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
        <User size={14} className="text-[var(--text-tertiary)] shrink-0" />
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{toFa(value.code)}</span>
        <span className="text-sm text-[var(--text-primary)] truncate flex-1">{value.name}</span>
        {value.phone && <span className="text-xs text-[var(--text-tertiary)] shrink-0" dir="ltr">{formatPhone(value.phone)}</span>}
        {!disabled && (
          <button type="button" onClick={() => onChange(null)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]" aria-label="حذف">
            <X size={14} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder ?? 'جستجو مشتری...'}
          disabled={disabled}
          className={cn(
            'h-11 w-full rounded-md border bg-[var(--bg-primary)] ps-10 pe-3 text-sm',
            'border-[var(--border-primary)] focus:border-[var(--text-primary)] focus:outline-none'
          )}
        />
      </div>
      {open && (
        <div className="absolute z-50 top-full mt-1 w-full max-h-72 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-lg">
          {loading ? (
            <div className="px-3 py-4 text-center text-xs text-[var(--text-tertiary)]">در حال جستجو...</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-[var(--text-tertiary)]">
              {query.length === 0 ? 'برای دیدن مشتریان تایپ کنید' : 'مشتری پیدا نشد'}
            </div>
          ) : (
            <ul>
              {results.map((c) => (
                <li key={c.id}>
                  <button type="button"
                    onClick={() => { onChange(c); setQuery(''); setResults([]); setOpen(false); }}
                    className="w-full text-start px-3 py-2 hover:bg-[var(--interactive-hover)] flex items-center gap-2"
                  >
                    <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{toFa(c.code)}</span>
                    <span className="text-sm text-[var(--text-primary)] truncate flex-1">{c.name}</span>
                    {c.phone && <span className="text-xs text-[var(--text-tertiary)] shrink-0" dir="ltr">{formatPhone(c.phone)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
