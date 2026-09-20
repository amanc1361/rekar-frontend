'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, User, X } from 'lucide-react';
import { useTypeaheadNav } from '@/components/keyboard/useTypeaheadNav';
import { cn } from '@/lib/utils';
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

  const handleSelect = (c: typeof results[number]) => {
    onChange(c);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const { highlighted, setHighlighted, setOptionRef, onKeyDown } = useTypeaheadNav({
    items: results,
    isOpen: open,
    onSelect: handleSelect,
    onOpen: () => setOpen(true),
    onClose: () => setOpen(false),
    resetKey: query,
  });

  if (value) {
    return (
      <div className="flex items-center gap-2 h-11 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
        <User size={14} className="text-[var(--text-tertiary)] shrink-0" />
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{value.code}</span>
        <span className="text-sm text-[var(--text-primary)] truncate flex-1">{value.name}</span>
        {value.phone && <span className="text-xs text-[var(--text-tertiary)] shrink-0" dir="ltr">{value.phone}</span>}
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
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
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
            <ul role="listbox">
              {results.map((c, i) => (
                <li key={c.id}>
                  <button type="button"
                    ref={setOptionRef(i)}
                    role="option"
                    aria-selected={i === highlighted}
                    onMouseEnter={() => setHighlighted(i)}
                    onClick={() => handleSelect(c)}
                    className={cn(
                      'w-full text-start px-3 py-2 flex items-center gap-2',
                      i === highlighted ? 'bg-[var(--interactive-hover)]' : 'hover:bg-[var(--interactive-hover)]',
                    )}
                  >
                    <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{c.code}</span>
                    <span className="text-sm text-[var(--text-primary)] truncate flex-1">{c.name}</span>
                    {c.phone && <span className="text-xs text-[var(--text-tertiary)] shrink-0" dir="ltr">{c.phone}</span>}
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
