'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import type { FiscalYearAccounting } from '@/types/api';

type ActiveFiscalYearContextValue = {
  fiscalYear: FiscalYearAccounting | null;
  loading: boolean;
  refresh: () => Promise<void>;
};

const ActiveFiscalYearContext = createContext<ActiveFiscalYearContextValue | null>(null);

/**
 * ActiveFiscalYearProvider — context برای نگه داشتن سال مالی فعال در سراسر صفحات حسابداری
 *
 * هر صفحه‌ی فرزند می‌تواند با useActiveFiscalYear() مقدار را بگیرد بدون اینکه دوباره
 * از API بپرسد. هنگام موفقیت در ساخت/تغییر سال مالی، refresh() صدا زده می‌شود.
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

  const refresh = async () => {
    setLoading(true);
    const result = await getActiveFiscalYearAction(tenantId);
    if (result.status === 'success') {
      setFiscalYear(result.data);
    }
    setLoading(false);
  };

  return (
    <ActiveFiscalYearContext.Provider value={{ fiscalYear, loading, refresh }}>
      {children}
    </ActiveFiscalYearContext.Provider>
  );
}

export function useActiveFiscalYear(): ActiveFiscalYearContextValue {
  const ctx = useContext(ActiveFiscalYearContext);
  if (!ctx) {
    // Fallback when no provider exists
    return { fiscalYear: null, loading: false, refresh: async () => {} };
  }
  return ctx;
}
