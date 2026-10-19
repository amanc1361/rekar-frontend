'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Package, X } from 'lucide-react';
import { cn, toFa } from '@/lib/utils';
import { useTypeaheadNav } from '@/components/keyboard/useTypeaheadNav';
import { searchVariantsAction } from '../catalog/actions';
import type { VariantInfo } from '../catalog/types';

type Props = {
  tenantId: string;
  value: VariantInfo | null;
  onChange: (product: VariantInfo | null) => void;
  placeholder?: string;
  disabled?: boolean;
  /** حالت کم‌ارتفاع برای داخل ردیف‌های جدول فاکتور */
  compact?: boolean;
};

/**
 * VariantPicker — جست‌وجوی قلم قابل نگهداری (گونه) با کد، نام، SKU یا بارکد.
 * کالای ساده = گونه‌ی پیش‌فرضش؛ گونه‌ی کالای متغیر با برچسبش («تی‌شرت (مشکی / M)»).
 */
export function VariantPicker({ tenantId, value, onChange, placeholder, disabled, compact }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<VariantInfo[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounced search
  useEffect(() => {
    if (!open) return;
    if (query.length === 0 && results.length > 0) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      const result = await searchVariantsAction(tenantId, query);
      if (cancelled) return;
      if (result.status === 'success') {
        setResults(result.data);
      }
      setLoading(false);
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open, tenantId]);

  // close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSelect = (p: VariantInfo) => {
    onChange(p);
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

  // Selected product display
  if (value) {
    return (
      <div className={cn(
        'flex items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]',
        compact ? 'h-9 px-2' : 'h-11 px-3',
      )}>
        <Package size={14} className="text-[var(--text-tertiary)] shrink-0" />
        <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{toFa(value.code)}</span>
        <span className="text-sm text-[var(--text-primary)] truncate flex-1">{value.display_name}</span>
        <span className="text-xs text-[var(--text-tertiary)] shrink-0">{value.base_unit}</span>
        {!disabled && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            aria-label="حذف انتخاب"
          >
            <X size={14} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search size={14} className={cn(
          'absolute top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none',
          compact ? 'start-2' : 'start-3',
        )} />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          placeholder={placeholder ?? 'جستجو کالا...'}
          disabled={disabled}
          className={cn(
            'w-full rounded-md border bg-[var(--bg-primary)] text-sm',
            compact ? 'h-9 ps-8 pe-2' : 'h-11 ps-10 pe-3',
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
              {query.length === 0 ? 'برای دیدن کالاها تایپ کنید' : 'کالایی پیدا نشد'}
            </div>
          ) : (
            <ul role="listbox">
              {results.map((p, i) => (
                <li key={p.variant_id}>
                  <button
                    type="button"
                    ref={setOptionRef(i)}
                    role="option"
                    aria-selected={i === highlighted}
                    onMouseEnter={() => setHighlighted(i)}
                    onClick={() => handleSelect(p)}
                    className={cn(
                      'w-full text-start px-3 py-2 flex items-center gap-2',
                      i === highlighted ? 'bg-[var(--interactive-hover)]' : 'hover:bg-[var(--interactive-hover)]',
                    )}
                  >
                    <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)] shrink-0">{toFa(p.code)}</span>
                    <span className="text-sm text-[var(--text-primary)] truncate flex-1">{p.display_name}</span>
                    <span className="text-xs text-[var(--text-tertiary)] shrink-0">{p.base_unit}</span>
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
