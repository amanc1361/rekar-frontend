'use client';

import { setPrintContext } from '@/components/print/sheet/PrintSheet';
import {
  createContext, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';

export type ShellFiscalYear = {
  id: string;
  name: string;
  status: string;
  start_date: string;
  end_date: string;
};

export type ShellTenant = {
  shortcuts?: import('@/features/tenant/components/WorkspaceShortcuts').Shortcut[];
  id: string;
  name: string;
  legalName: string | null;
  logoUrl: string | null;
  activeFiscalYearName: string | null;
  // دوره مالی برای سوییچر سایدبار
  fiscalYears?: ShellFiscalYear[];
  selectedFiscalYearId?: string | null;
  uiMode?: 'simple' | 'full';
};

type TenantShellContextValue = {
  userId: string;
  tenant: ShellTenant | null;
  setTenant: (tenant: ShellTenant | null) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
};

const TenantShellContext = createContext<TenantShellContextValue | null>(null);

export function TenantShellProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const [tenant, setTenant] = useState<ShellTenant | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const value = useMemo(
    () => ({ userId, tenant, setTenant, mobileNavOpen, setMobileNavOpen }),
    [userId, tenant, mobileNavOpen],
  );

  return (
    <TenantShellContext.Provider value={value}>
      {children}
    </TenantShellContext.Provider>
  );
}

export function useTenantShell() {
  const context = useContext(TenantShellContext);
  if (!context) {
    throw new Error('useTenantShell must be used within TenantShellProvider');
  }
  return context;
}

export function TenantShellSync({ tenant }: { tenant: ShellTenant }) {
  const { setTenant } = useTenantShell();

  useEffect(() => {
    setTenant(tenant);
    // سربرگ همه‌ی چاپ‌ها: نام رسمی شرکت و لوگو
    setPrintContext({ company: { name: tenant.legalName || tenant.name, logo: tenant.logoUrl } });
    return () => setTenant(null);
  }, [setTenant, tenant]);

  return null;
}
