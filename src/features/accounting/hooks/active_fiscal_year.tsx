'use client';

import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import type { FiscalYearAccounting } from '@/types/api';

type ActiveFiscalYearContextValue = {
  fiscalYear: FiscalYearAccounting | null;
  loading: boolean;
  refresh: () => Promise<void>;
};

const ActiveFiscalYearContext = createContext<ActiveFiscalYearContextValue | null>(null);

/**
 * ActiveFiscalYearProvider — context برای نگه داشتن دوره مالی فعال در سراسر صفحات حسابداری
 *
 * هر صفحه‌ی فرزند می‌تواند با useActiveFiscalYear() مقدار را بگیرد بدون اینکه دوباره
 * از API بپرسد. هنگام موفقیت در ساخت/تغییر دوره مالی، refresh() صدا زده می‌شود.
 */
export function ActiveFiscalYearProvider({
  tenantId, initialFiscalYear, children,
}: {
  tenantId: string;
  initialFiscalYear: FiscalYearAccounting | null;
  children: ReactNode;
}) {
  const [fiscalYear, setFiscalYear] = useState<FiscalYearAccounting | null>(initialFiscalYear);
  const [loading, setLoading] = useState(false);

  // Re-sync state whenever the server-rendered prop changes
  // (مثلاً بعد از router.refresh() که layout تازه می‌شود)
  useEffect(() => {
    setFiscalYear(initialFiscalYear);
  }, [initialFiscalYear]);

  // useCallback تا reference پایدار باشد و باعث infinite loop در consumers نشود
  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await getActiveFiscalYearAction(tenantId);
    if (result.status === 'success') {
      setFiscalYear(result.data);
    }
    setLoading(false);
  }, [tenantId]);

  const value = useMemo<ActiveFiscalYearContextValue>(
    () => ({ fiscalYear, loading, refresh }),
    [fiscalYear, loading, refresh],
  );

  return (
    <ActiveFiscalYearContext.Provider value={value}>
      {children}
    </ActiveFiscalYearContext.Provider>
  );
}

// Stable fallback object — اگر provider نباشد، reference پایدار برمی‌گردانیم
// تا useEffect در consumers infinite trigger نشود
const STABLE_FALLBACK: ActiveFiscalYearContextValue = {
  fiscalYear: null,
  loading: false,
  refresh: async () => {},
};

export function useActiveFiscalYear(): ActiveFiscalYearContextValue {
  const ctx = useContext(ActiveFiscalYearContext);
  return ctx ?? STABLE_FALLBACK;
}
