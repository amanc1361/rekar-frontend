'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui';
import { searchAccountsAction } from '../actions';
import type { LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  value?: LedgerAccount | null;
  onChange: (account: LedgerAccount | null) => void;
  postableOnly?: boolean;
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
};

/**
 * AccountPicker — autocomplete با debounce
 * کاربر کد یا نام را می‌زند، نتایج فیلتر می‌شوند، با کلیک انتخاب می‌شود
 */
export function AccountPicker({
  tenantId, value, onChange,
  postableOnly = true, placeholder = 'جستجو سرفصل...',
  error, disabled,
}: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LedgerAccount[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<number | null>(null);

  // close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // debounced search
  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (!isOpen) return;

    debounceRef.current = window.setTimeout(() => {
      startTransition(async () => {
        const result = await searchAccountsAction(tenantId, query, postableOnly);
        if (result.status === 'success') {
          setResults(result.data);
        }
      });
    }, 200);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [query, isOpen, tenantId, postableOnly]);

  const handleSelect = (acc: LedgerAccount) => {
    onChange(acc);
    setIsOpen(false);
    setQuery('');
  };

  const handleClear = () => {
    onChange(null);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      {value ? (
        <div
          className={cn(
            'h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 flex items-center gap-2',
            'text-sm cursor-pointer transition-colors',
            error
              ? 'border-[var(--danger)]'
              : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)]',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
          onClick={() => !disabled && setIsOpen(!isOpen)}
        >
          <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">
            {value.code}
          </span>
          <span className="text-[var(--text-primary)] truncate flex-1">
            {value.name}
          </span>
          {!disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              aria-label="پاک کردن"
            >
              <X size={14} />
            </button>
          )}
        </div>
      ) : (
        <Input
          iconStart={<Search size={16} />}
          iconEnd={<ChevronDown size={14} />}
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          error={error}
          disabled={disabled}
          autoComplete="off"
        />
      )}

      {isOpen && !value && (
        <div className="absolute top-full mt-1 w-full max-h-72 overflow-y-auto bg-[var(--bg-elevated)] border border-[var(--border-primary)] rounded-md shadow-lg z-50">
          {pending && results.length === 0 ? (
            <div className="p-3 text-center text-sm text-[var(--text-tertiary)]">
              در حال جستجو...
            </div>
          ) : results.length === 0 ? (
            <div className="p-3 text-center text-sm text-[var(--text-tertiary)]">
              {query ? 'سرفصلی یافت نشد' : 'برای جستجو کد یا نام را وارد کنید'}
            </div>
          ) : (
            <ul className="py-1">
              {results.map((acc) => (
                <li key={acc.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(acc)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-start hover:bg-[var(--interactive-hover)] transition-colors"
                  >
                    <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums shrink-0">
                      {acc.code}
                    </span>
                    <span className="text-[var(--text-primary)] truncate">{acc.name}</span>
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
