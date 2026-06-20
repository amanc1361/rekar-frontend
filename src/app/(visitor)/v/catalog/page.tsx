'use client';

import { useEffect, useState } from 'react';
import { Search, Package, ImageIcon, ScanLine } from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { VisitorBottomNav } from '@/features/visitor/components/VisitorBottomNav';
import { BarcodeScanner } from '@/features/visitor/components/BarcodeScanner';
import { getProductsOffline } from '@/features/visitor/lib/offlineRepo';
import { type VisitorProduct } from '@/features/visitor/api';

export default function VisitorCatalogPage() {
  return (
    <VisitorAuthGuard>
      {() => <CatalogGrid />}
    </VisitorAuthGuard>
  );
}

function CatalogGrid() {
  const [list, setList] = useState<VisitorProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const handler = setTimeout(async () => {
      try {
        const cached = await getProductsOffline({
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

  // محصولات با عکس را اول نشان دهیم (visual catalog priority)
  const sorted = [...list].sort((a, b) => {
    if (a.image_url && !b.image_url) return -1;
    if (!a.image_url && b.image_url) return 1;
    return 0;
  });

  return (
    <div className="min-h-dvh pb-20">
      <header className="sticky top-0 z-30 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-5 py-3">
        <h1 className="text-lg font-bold mb-3">کاتالوگ محصولات</h1>
        <div className="relative">
          <Search
            size={16}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو نام یا کد..."
            className="w-full h-11 ps-10 pe-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
          />
        </div>
      </header>

      <div className="px-3 py-3">
        {loading && list.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
            در حال بارگذاری...
          </div>
        ) : sorted.length === 0 ? (
          <div className="p-8 text-center">
            <Package size={36} className="mx-auto text-[var(--text-tertiary)] mb-2" />
            <div className="text-sm text-[var(--text-tertiary)]">
              {query ? 'محصولی یافت نشد' : 'هنوز محصولی ثبت نشده'}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {sorted.map((p) => (
              <div
                key={p.id}
                className="bg-[var(--bg-primary)] rounded-xl overflow-hidden border border-[var(--border-primary)]"
              >
                <div className="aspect-square bg-[var(--bg-secondary)] flex items-center justify-center relative">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <ImageIcon size={32} className="text-[var(--text-tertiary)]" />
                  )}
                </div>
                <div className="p-3">
                  <div className="text-sm font-medium line-clamp-2">{p.name}</div>
                  {p.code && (
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums mt-1" dir="ltr">
                      {p.code}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB scanner */}
      <button
        type="button"
        onClick={() => setShowScanner(true)}
        className="fixed bottom-20 end-4 z-40 w-14 h-14 rounded-full bg-[var(--primary)] text-white shadow-lg flex items-center justify-center active:scale-95"
        title="اسکن بارکد"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ScanLine size={24} />
      </button>

      {showScanner && (
        <BarcodeScanner
          onDetect={(code) => {
            setQuery(code);
            setShowScanner(false);
          }}
          onClose={() => setShowScanner(false)}
        />
      )}

      <VisitorBottomNav />
    </div>
  );
}
