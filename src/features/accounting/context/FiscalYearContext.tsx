'use client';

import { createContext, useContext, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { FiscalYearAccounting } from '@/types/api';
import { selectFiscalYearAction } from './actions';

type Ctx = {
  selected: FiscalYearAccounting | null;
  all: FiscalYearAccounting[];
  switching: boolean;
  switchTo: (fyId: string) => void;
  tenantId: string;
};

const FiscalYearContext = createContext<Ctx | null>(null);

type ProviderProps = {
  tenantId: string;
  selected: FiscalYearAccounting | null;
  all: FiscalYearAccounting[];
  children: ReactNode;
};

export function FiscalYearProvider({ tenantId, selected, all, children }: ProviderProps) {
  const router = useRouter();
  const [switching, startTransition] = useTransition();

  const switchTo = (fyId: string) => {
    startTransition(async () => {
      await selectFiscalYearAction(tenantId, fyId);
      router.refresh();
    });
  };

  return (
    <FiscalYearContext.Provider value={{ selected, all, switching, switchTo, tenantId }}>
      {children}
    </FiscalYearContext.Provider>
  );
}

/**
 * Hook to read the active fiscal year context.
 * Returns null if used outside a provider (e.g. Topbar on non-tenant pages),
 * so consumers like the global switcher can render nothing gracefully.
 */
export function useFiscalYearOptional(): Ctx | null {
  return useContext(FiscalYearContext);
}

/**
 * Strict version — throws if used outside a provider.
 */
export function useFiscalYear(): Ctx {
  const ctx = useContext(FiscalYearContext);
  if (!ctx) {
    throw new Error('useFiscalYear must be used within a FiscalYearProvider');
  }
  return ctx;
}

/**
 * Convenience hook for forms: returns the active fiscal year ID or empty string.
 * Useful for default form values.
 */
export function useActiveFiscalYearId(): string {
  const { selected } = useFiscalYear();
  return selected?.id ?? '';
}
