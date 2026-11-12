'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import type { KeyboardEvent } from 'react';
import Link from 'next/link';
import { Search, ChevronDown, X, Plus } from 'lucide-react';
import { cn, toFa, toEn } from '@/lib/utils';
import { Input } from '@/components/ui';
import { searchAccountsAction } from '../actions';
import { recentAccounts, recordAccountUse } from '../recent-accounts';
import { QuickAccountDialog } from './QuickAccountDialog';
import type { LedgerAccount } from '@/types/api';

type DropdownPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

type Props = {
  tenantId: string;
  value?: LedgerAccount | null;
  onChange: (account: LedgerAccount | null) => void;
  postableOnly?: boolean;
  level?: number;
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
  onSelectComplete?: () => void;
  /** اجازه‌ی ساخت حساب جدید وقتی جستجو نتیجه ندارد */
  allowCreate?: boolean;
};

/**
 * AccountPicker — autocomplete با debounce
 * کاربر کد یا نام را می‌زند، نتایج فیلتر می‌شوند، با کلیک انتخاب می‌شود
 */
export function AccountPicker({
  tenantId, value, onChange,
  postableOnly = true, placeholder = 'جستجو سرفصل (کد یا نام)...',
  level, error, disabled, onSelectComplete, allowCreate = false,
}: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [recents, setRecents] = useState<LedgerAccount[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LedgerAccount[]>([]);
  // نتایج فعلی مال کدام متن‌اند — تا Enter وسط تأخیر جست‌وجو دیالوگ ساخت را اشتباهی باز نکند
  const [resultsFor, setResultsFor] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition | null>(null);
  const [pending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const debounceRef = useRef<number | null>(null);

  const updateDropdownPosition = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const viewportPadding = 12;
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const spaceAbove = rect.top - viewportPadding;
    const openAbove = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(180, Math.min(320, openAbove ? spaceAbove : spaceBelow));

    setDropdownPosition({
      top: openAbove ? rect.top - maxHeight - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      maxHeight,
    });
  }, []);

  // close on outside click
  useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const reposition = () => updateDropdownPosition();
    document.addEventListener('mousedown', handler);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('mousedown', handler);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [isOpen, updateDropdownPosition]);

  // وقتی انتخابگر باز می‌شود و هنوز چیزی تایپ نشده، حساب‌های پرتکرار
  // اخیر نشان داده می‌شوند — صندوق و بانک بدون تایپ انتخاب می‌شوند.
  useEffect(() => {
    if (isOpen && !query.trim()) setRecents(recentAccounts(tenantId, 8));
  }, [isOpen, query, tenantId]);

  // debounced search
  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (!isOpen) return;

    debounceRef.current = window.setTimeout(() => {
      startTransition(async () => {
        const result = await searchAccountsAction(tenantId, toEn(query), postableOnly, level);
        if (result.status === 'success') {
          setResults(result.data);
          setResultsFor(query);
          setHighlightedIndex(0);
        }
      });
    }, 200);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [query, isOpen, tenantId, postableOnly, level]);

  useEffect(() => {
    if (!isOpen) setHighlightedIndex(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({
      block: 'nearest',
    });
  }, [highlightedIndex, isOpen]);

  const handleSelect = (acc: LedgerAccount) => {
    recordAccountUse(tenantId, acc); // برای فهرست «پرکاربرد اخیر»
    onChange(acc);
    setIsOpen(false);
    setQuery('');
    window.setTimeout(() => onSelectComplete?.(), 0);
  };

  const handleClear = () => {
    onChange(null);
    setQuery('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(true);
      setHighlightedIndex((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      setHighlightedIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === 'Enter' && isOpen && results[highlightedIndex]) {
      event.preventDefault();
      event.stopPropagation();
      handleSelect(results[highlightedIndex]);
      return;
    }

    // جست‌وجو نتیجه نداشت: Enter دیالوگ ساخت معین را با همین متن باز می‌کند —
    // بدون این، گزینه‌ی ساخت فقط با موس در دسترس بود.
    if (event.key === 'Enter' && allowCreate && query.trim() && resultsFor === query && results.length === 0) {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      setCreateOpen(true);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {value ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          className={cn(
            'h-10 w-full rounded-md border bg-[var(--bg-primary)] px-3 flex items-center gap-2',
            'text-sm cursor-pointer transition-colors',
            error
              ? 'border-[var(--danger)]'
              : 'border-[var(--border-primary)] hover:border-[var(--border-secondary)]',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              event.stopPropagation();
              onSelectComplete?.();
            }
          }}
        >
          <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums">
            {toFa(value.code)}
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
          onKeyDown={handleKeyDown}
          error={error}
          disabled={disabled}
          autoComplete="off"
        />
      )}

      {isOpen && !value && dropdownPosition && (
        <div
          className="fixed overflow-y-auto bg-[var(--bg-elevated)] border border-[var(--border-primary)] rounded-md shadow-lg z-50"
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
          }}
        >
          {pending && results.length === 0 ? (
            <div className="p-3 text-center text-sm text-[var(--text-tertiary)]">
              در حال جستجو...
            </div>
          ) : results.length === 0 ? (
            <div className="py-1">
              {!query && recents.length > 0 ? (
                <>
                  <div className="px-3 pb-1 pt-2 text-[11px] text-[var(--text-tertiary)]">پرکاربرد اخیر</div>
                  <ul>
                    {recents.map((acc) => (
                      <li key={acc.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelect(acc)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-start text-sm hover:bg-[var(--bg-secondary)]"
                        >
                          <span className="font-mono text-xs text-[var(--text-tertiary)]">{toFa(acc.code)}</span>
                          <span className="truncate">{acc.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="p-3 text-center text-sm text-[var(--text-tertiary)]">
                  {query ? 'سرفصلی یافت نشد' : 'برای جستجو کد یا نام را وارد کنید'}
                </div>
              )}
              {allowCreate && query.trim().length > 0 && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { setIsOpen(false); setCreateOpen(true); }}
                  className="flex w-full items-center gap-2 border-t border-[var(--border-primary)] px-3 py-2.5 text-start text-sm text-[var(--color-brand-600)] hover:bg-[var(--bg-secondary)]"
                >
                  <Plus size={14} />
                  ساخت معین «{query.trim()}»
                  {resultsFor === query && results.length === 0 && <kbd className="ms-auto rounded border border-[var(--border-primary)] px-1.5 text-[10px] text-[var(--text-tertiary)]">Enter</kbd>}
                </button>
              )}
            </div>
          ) : (
            <ul className="py-1">
              {results.map((acc, index) => (
                <li key={acc.id}>
                  <button
                    ref={(element) => {
                      optionRefs.current[index] = element;
                    }}
                    type="button"
                    onClick={() => handleSelect(acc)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={cn(
                      'w-full flex items-center gap-2 px-3 py-2 text-sm text-start transition-colors',
                      highlightedIndex === index
                        ? 'bg-[var(--interactive-hover)]'
                        : 'hover:bg-[var(--interactive-hover)]'
                    )}
                  >
                    <span className="font-mono text-xs text-[var(--text-tertiary)] tabular-nums shrink-0">
                      {toFa(acc.code)}
                    </span>
                    <span className="text-[var(--text-primary)] truncate">{acc.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* لینک ساخت سرفصل جدید — در تب جدید تا سند فعلی از دست نرود */}
          <Link
            href={`/tenants/${tenantId}/accounting/coa`}
            target="_blank"
            className="flex items-center gap-2 border-t border-[var(--border-primary)] px-3 py-2.5 text-xs font-medium text-[var(--brand-primary)] transition-colors hover:bg-[var(--interactive-hover)]"
          >
            <Plus size={13} />
            ساخت سرفصل جدید
          </Link>
        </div>
      )}
      {allowCreate && (
        <QuickAccountDialog
          tenantId={tenantId}
          open={createOpen}
          initialName={query.trim()}
          onClose={() => setCreateOpen(false)}
          onCreated={(acc) => { handleSelect(acc); setCreateOpen(false); }}
        />
      )}
    </div>
  );
}
