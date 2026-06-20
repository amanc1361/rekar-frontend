'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FileText } from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { VisitorBottomNav } from '@/features/visitor/components/VisitorBottomNav';
import { visitorListMyDocuments } from '@/features/visitor/api';
import { toFa, formatNumber, cn } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { SalesDocument } from '@/types/api';

export default function VisitorDocumentsPage() {
  return (
    <Suspense fallback={null}>
      <VisitorAuthGuard>
        {() => <DocumentsList />}
      </VisitorAuthGuard>
    </Suspense>
  );
}

function DocumentsList() {
  const sp = useSearchParams();
  const initialType = (sp.get('type') as 'quote' | 'invoice' | null) ?? undefined;
  const [type, setType] = useState<'quote' | 'invoice' | undefined>(initialType);
  const [list, setList] = useState<SalesDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const data = await visitorListMyDocuments({ type, limit: 200 });
        if (!cancelled) setList(data);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [type]);

  return (
    <div className="min-h-dvh pb-20">
      <header className="sticky top-0 z-30 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-5 py-3">
        <h1 className="text-lg font-bold mb-3">سفارش‌های من</h1>
        <div className="flex gap-2 text-xs">
          <FilterChip active={!type} onClick={() => setType(undefined)}>
            همه
          </FilterChip>
          <FilterChip active={type === 'invoice'} onClick={() => setType('invoice')}>
            فاکتور
          </FilterChip>
          <FilterChip active={type === 'quote'} onClick={() => setType('quote')}>
            پیش‌فاکتور
          </FilterChip>
        </div>
      </header>

      <div className="px-3 py-2">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
            در حال بارگذاری...
          </div>
        ) : list.length === 0 ? (
          <div className="p-8 text-center">
            <FileText size={36} className="mx-auto text-[var(--text-tertiary)] mb-2" />
            <div className="text-sm text-[var(--text-tertiary)]">
              هنوز سفارشی ندارید
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((d) => (
              <Link
                key={d.id}
                href={`/v/documents/${d.id}`}
                className="block bg-[var(--bg-primary)] rounded-xl p-4 border border-[var(--border-primary)] active:bg-[var(--bg-secondary)]/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={cn(
                          'inline-block px-1.5 py-0.5 rounded text-xs',
                          d.document_type === 'invoice'
                            ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
                            : 'bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]',
                        )}
                      >
                        {d.document_type === 'invoice' ? 'فاکتور' : 'پیش‌فاکتور'}
                      </span>
                      <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                        #{toFa(d.document_number)}
                      </span>
                    </div>
                    <div className="text-sm font-medium truncate">
                      {(d as { customer_name?: string }).customer_name ?? '—'}
                    </div>
                    <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                      {formatIsoJalali(d.document_date.slice(0, 10))}
                    </div>
                  </div>
                  <div className="text-base font-bold tabular-nums">
                    {formatNumber(d.total_amount)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <VisitorBottomNav />
    </div>
  );
}

function FilterChip({
  active, onClick, children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'h-8 rounded-md border-2 px-3 text-xs transition-all',
        active
          ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)] font-semibold shadow-sm'
          : 'border-transparent bg-[var(--bg-secondary)] text-[var(--text-secondary)]',
      )}
    >
      {children}
    </button>
  );
}
