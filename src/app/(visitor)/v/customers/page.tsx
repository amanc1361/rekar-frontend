'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Plus, User } from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { VisitorBottomNav } from '@/features/visitor/components/VisitorBottomNav';
import { getCustomersOffline } from '@/features/visitor/lib/offlineRepo';
import type { Customer } from '@/types/api';

export default function VisitorCustomersPage() {
  return (
    <VisitorAuthGuard>
      {() => <CustomersList />}
    </VisitorAuthGuard>
  );
}

function CustomersList() {
  const [list, setList] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    const handler = setTimeout(async () => {
      try {
        // cache fast، سپس background refresh
        const cached = await getCustomersOffline({
          query,
          onUpdate: (fresh) => {
            if (!cancelled) setList(fresh);
          },
        });
        if (!cancelled) setList(cached);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handler);
    };
  }, [query]);

  return (
    <div className="min-h-dvh pb-20">
      <header className="sticky top-0 z-30 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-5 py-3">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h1 className="text-lg font-bold">مشتری‌ها</h1>
          <Link
            href="/v/customers/new"
            className="flex items-center gap-1 px-3 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-medium active:scale-[0.97]"
          >
            <Plus size={16} />
            جدید
          </Link>
        </div>
        <div className="relative">
          <Search
            size={16}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو نام، کد، تلفن..."
            className="w-full h-11 ps-10 pe-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
          />
        </div>
      </header>

      <div className="px-3 py-2">
        {loading && list.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
            در حال بارگذاری...
          </div>
        ) : list.length === 0 ? (
          <div className="p-8 text-center">
            <User size={36} className="mx-auto text-[var(--text-tertiary)] mb-2" />
            <div className="text-sm text-[var(--text-tertiary)]">
              {query ? 'مشتری‌ای یافت نشد' : 'هنوز مشتری ندارید'}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((c) => (
              <Link
                key={c.id}
                href={`/v/customers/${c.id}`}
                className="block bg-[var(--bg-primary)] rounded-xl p-4 border border-[var(--border-primary)] active:bg-[var(--bg-secondary)]/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{c.name}</div>
                    <div className="text-xs text-[var(--text-tertiary)] mt-1 flex items-center gap-2 tabular-nums">
                      {c.code && <span dir="ltr">{c.code}</span>}
                      {c.phone && <span dir="ltr">· {c.phone}</span>}
                    </div>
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
