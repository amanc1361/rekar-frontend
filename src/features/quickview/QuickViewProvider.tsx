'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { ProductQuickView } from './ProductQuickView';
import { CustomerQuickView } from './CustomerQuickView';

/**
 * پنل کشویی «نگاه سریع».
 *
 * بخش بزرگی از باز کردن پنجره‌ی دوم برای یک نگاه کوتاه است: موجودی این
 * کالا چقدر است؟ مانده‌ی این مشتری؟ به‌جای ترک فاکتور، کارت از کنار باز
 * می‌شود، کاربر می‌بیند، می‌بندد — و فاکتور دست‌نخورده سر جایش است.
 *
 * غیرمدال است: فاکتور پشتش قابل استفاده می‌ماند، پس کاربر می‌تواند
 * همزمان موجودی را ببیند و مقدار را بنویسد. Esc می‌بندد.
 *
 * هر جای برنامه با useQuickView().openProduct(id) صدایش می‌زند.
 */

type Target =
  | { kind: 'product'; id: string }
  | { kind: 'customer'; id: string };

type Ctx = {
  openProduct: (id: string) => void;
  openCustomer: (id: string) => void;
  close: () => void;
};

const QuickViewContext = createContext<Ctx | null>(null);

/** بیرون از provider، بی‌اثر است — تا کامپوننت‌ها بدون شرط صدایش بزنند */
export function useQuickView(): Ctx {
  return (
    useContext(QuickViewContext) ?? {
      openProduct: () => {},
      openCustomer: () => {},
      close: () => {},
    }
  );
}

export function QuickViewProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const tenantMatch = pathname.match(/^\/tenants\/([^/]+)/);
  const tenantId = tenantMatch && tenantMatch[1] !== 'new' ? tenantMatch[1] : null;

  const [target, setTarget] = useState<Target | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const open = useCallback((t: Target) => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setTarget(t);
  }, []);

  const close = useCallback(() => {
    setTarget(null);
    // فوکوس به همان‌جا برگردد که کاربر بود — مثلاً ردیف فاکتور
    window.setTimeout(() => returnFocus.current?.focus?.(), 0);
  }, []);

  // تغییر صفحه = بستن پنل (کارت کالای فاکتور قبلی نباید روی صفحه‌ی بعد بماند)
  useEffect(() => {
    setTarget(null);
  }, [pathname]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [target, close]);

  const value = useMemo<Ctx>(
    () => ({
      openProduct: (id) => open({ kind: 'product', id }),
      openCustomer: (id) => open({ kind: 'customer', id }),
      close,
    }),
    [open, close],
  );

  return (
    <QuickViewContext.Provider value={value}>
      {children}
      {target && tenantId && (
        <aside
          ref={panelRef}
          tabIndex={-1}
          role="complementary"
          aria-label="نگاه سریع"
          className="fixed inset-y-0 end-0 z-50 flex w-full max-w-sm flex-col border-s border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] shadow-2xl outline-none animate-in slide-in-from-left duration-150"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-4 py-2.5">
            <span className="text-xs text-[var(--text-tertiary)]">
              {target.kind === 'product' ? 'کارت کالا' : 'کارت مشتری'}
              <span className="ms-2 text-[10px]">Esc برای بستن</span>
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="بستن"
              className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
            >
              <X size={16} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {target.kind === 'product' ? (
              <ProductQuickView key={target.id} tenantId={tenantId} productId={target.id} />
            ) : (
              <CustomerQuickView key={target.id} tenantId={tenantId} customerId={target.id} />
            )}
          </div>
        </aside>
      )}
    </QuickViewContext.Provider>
  );
}
