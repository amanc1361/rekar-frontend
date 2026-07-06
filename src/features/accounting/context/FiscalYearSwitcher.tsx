'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Calendar, ChevronDown, Check, Plus } from 'lucide-react';
import { useFiscalYearOptional } from './FiscalYearContext';
import { cn } from '@/lib/utils';

const statusLabel: Record<string, string> = {
  open: 'باز',
  closing: 'در حال بستن',
  closed: 'بسته‌شده',
  archived: 'آرشیو',
};

export function FiscalYearSwitcher() {
  const ctx = useFiscalYearOptional();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) {
      document.addEventListener('mousedown', onClick);
      return () => document.removeEventListener('mousedown', onClick);
    }
  }, [open]);

  // خارج از provider (مثلاً صفحات بدون tenant) چیزی نشان نده
  if (!ctx) return null;
  const { selected, all, switchTo, switching, tenantId } = ctx;

  if (all.length === 0) {
    return (
      <Link
        href={`/tenants/${tenantId}/accounting/fiscal-years/new`}
        className="flex items-center gap-2 h-9 px-3 rounded-md border border-dashed border-[var(--border-primary)] text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--brand-primary)] transition-colors"
      >
        <Plus size={14} />
        <span>ایجاد دوره مالی</span>
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={switching}
        className={cn(
          'flex items-center gap-2 h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm transition-colors',
          'hover:bg-[var(--interactive-hover)]',
          switching && 'opacity-60'
        )}
      >
        <Calendar size={14} className="text-[var(--text-muted)]" />
        <span className="font-medium">
          {selected ? selected.name : 'دوره مالی انتخاب نشده'}
        </span>
        <ChevronDown size={14} className={cn('text-[var(--text-muted)] transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute end-0 mt-1 w-72 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-lg z-50 overflow-hidden">
          <div className="px-3 py-2 text-xs text-[var(--text-muted)] border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
            دوره مالی فعال در همه فرم‌ها
          </div>
          <div className="max-h-72 overflow-y-auto">
            {all.map((fy) => {
              const isSelected = selected?.id === fy.id;
              return (
                <button
                  key={fy.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    if (!isSelected) switchTo(fy.id);
                  }}
                  className={cn(
                    'w-full text-start px-3 py-2.5 hover:bg-[var(--interactive-hover)] flex items-start justify-between gap-2 transition-colors',
                    isSelected && 'bg-[var(--bg-secondary)]'
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{fy.name}</p>
                    <p className="text-xs text-[var(--text-muted)]" dir="ltr">
                      {fy.start_date} → {fy.end_date}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span
                      className={cn(
                        'text-[10px] px-1.5 py-0.5 rounded',
                        fy.status === 'open' && 'bg-[var(--brand-success)]/10 text-[var(--brand-success)]',
                        fy.status === 'closing' && 'bg-[var(--brand-warning)]/10 text-[var(--brand-warning)]',
                        fy.status === 'closed' && 'bg-[var(--text-muted)]/10 text-[var(--text-muted)]',
                        fy.status === 'archived' && 'bg-[var(--text-muted)]/10 text-[var(--text-muted)]',
                      )}
                    >
                      {statusLabel[fy.status] ?? fy.status}
                    </span>
                    {isSelected && <Check size={14} className="text-[var(--brand-primary)]" />}
                  </div>
                </button>
              );
            })}
          </div>
          <Link
            href={`/tenants/${tenantId}/accounting/fiscal-years`}
            className="block px-3 py-2 text-xs text-[var(--text-muted)] border-t border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]"
          >
            مدیریت دوره های مالی ←
          </Link>
        </div>
      )}
    </div>
  );
}
