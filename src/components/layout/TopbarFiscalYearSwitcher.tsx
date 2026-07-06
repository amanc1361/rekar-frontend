'use client';

/**
 * TopbarFiscalYearSwitcher — سوییچر دوره مالی در نوار بالای برنامه
 *
 * داده را از TenantShellContext می‌گیرد (سراسری) و با selectFiscalYearAction
 * دوره مالی را در cookie سراسری ذخیره می‌کند. بعد از تغییر، router.refresh()
 * همه‌ی داده‌های سرور را با سال جدید بازخوانی می‌کند.
 *
 * طراحی: یک دکمه‌ی تک‌خطی، هم‌ارتفاع با سایر آیکن‌های نوار (h-9)، که با کلیک
 * منوی انتخاب سال را باز می‌کند.
 */

import { useState, useRef, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CalendarDays, ChevronDown, Check, Plus, Settings2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTenantShell } from './TenantShellContext';
import { selectFiscalYearAction } from '@/features/accounting/context/actions';

const statusLabel: Record<string, string> = {
  open: 'باز',
  closing: 'در حال بستن',
  closed: 'بسته‌شده',
  archived: 'آرشیو',
};

export function TopbarFiscalYearSwitcher() {
  const { tenant } = useTenantShell();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [switching, startTransition] = useTransition();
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

  if (!tenant) return null;

  const tenantId = tenant.id;
  const all = tenant.fiscalYears ?? [];
  const selectedId = tenant.selectedFiscalYearId ?? null;
  const selected = all.find((fy) => fy.id === selectedId) ?? null;

  const switchTo = (fyId: string) => {
    setOpen(false);
    if (fyId === selectedId) return;
    startTransition(async () => {
      await selectFiscalYearAction(tenantId, fyId);
      router.refresh();
    });
  };

  if (all.length === 0) {
    return (
      <Link
        href={`/tenants/${tenantId}/accounting/fiscal-years/new`}
        className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] transition-colors whitespace-nowrap shrink-0"
      >
        <Plus size={15} className="shrink-0" />
        افزودن دوره مالی
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={switching}
        className={cn(
          'inline-flex items-center gap-2 h-9 px-3 rounded-md text-sm whitespace-nowrap transition-colors',
          'text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]',
          open && 'bg-[var(--interactive-hover)]',
          switching && 'opacity-60 cursor-wait'
        )}
        title="تغییر دوره مالی فعال"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {switching ? (
          <Loader2 size={16} className="shrink-0 animate-spin text-[var(--text-muted)]" />
        ) : (
          <CalendarDays size={16} className="shrink-0 text-[var(--text-muted)]" />
        )}
        <span className="text-[var(--text-muted)] hidden md:inline">دوره مالی</span>
        <span className="font-medium tabular-nums">{selected?.name ?? '—'}</span>
        <ChevronDown
          size={14}
          className={cn('shrink-0 text-[var(--text-muted)] transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute top-[calc(100%+6px)] end-0 w-72 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-lg z-50 overflow-hidden"
        >
          <div className="px-3 py-2.5 text-xs font-medium text-[var(--text-muted)] border-b border-[var(--border-primary)]">
            انتخاب دوره مالی فعال
          </div>

          <div className="max-h-80 overflow-y-auto p-1">
            {all.map((fy) => {
              const isSelected = selectedId === fy.id;
              return (
                <button
                  key={fy.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => switchTo(fy.id)}
                  className={cn(
                    'w-full text-start px-2.5 py-2 rounded-md flex items-center gap-2.5 transition-colors',
                    isSelected
                      ? 'bg-[color-mix(in_srgb,var(--color-brand-500)_10%,transparent)]'
                      : 'hover:bg-[var(--interactive-hover)]'
                  )}
                >
                  <span
                    className={cn(
                      'flex items-center justify-center w-5 shrink-0',
                      isSelected ? 'text-[var(--color-brand-600)]' : 'text-transparent'
                    )}
                  >
                    <Check size={16} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="font-medium text-sm text-[var(--text-primary)] tabular-nums">
                        {fy.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-muted)]">
                        {statusLabel[fy.status] ?? fy.status}
                      </span>
                    </span>
                    <span className="block text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums" dir="ltr">
                      {fy.start_date} → {fy.end_date}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <Link
            href={`/tenants/${tenantId}/accounting/fiscal-years`}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--text-secondary)] border-t border-[var(--border-primary)] hover:bg-[var(--interactive-hover)] transition-colors"
          >
            <Settings2 size={14} className="shrink-0" />
            مدیریت دوره های مالی
          </Link>
        </div>
      )}
    </div>
  );
}
