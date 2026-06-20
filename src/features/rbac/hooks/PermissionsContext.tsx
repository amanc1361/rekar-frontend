'use client';

import { createContext, useContext, type ReactNode } from 'react';

type PermissionsContextValue = {
  permissions: Set<string>;
  isOwner: boolean;
  /** بررسی یک permission code خاص (مثال: "sales:invoice:create") */
  can: (code: string) => boolean;
  /** بررسی همه permissions ـ AND */
  canAll: (codes: string[]) => boolean;
  /** بررسی هر یک ـ OR */
  canAny: (codes: string[]) => boolean;
  /** بررسی ماژول (مثال: "sales") — true اگر حداقل یک permission از اون ماژول دارد */
  canModule: (module: string) => boolean;
};

const PermissionsContext = createContext<PermissionsContextValue | null>(null);

export function PermissionsProvider({
  permissions, isOwner = false, children,
}: {
  permissions: string[];
  isOwner?: boolean;
  children: ReactNode;
}) {
  const permSet = new Set(permissions);

  const can = (code: string): boolean => {
    if (isOwner) return true;
    if (permSet.has('*')) return true;
    return permSet.has(code);
  };

  const canAll = (codes: string[]) => codes.every(can);
  const canAny = (codes: string[]) => codes.some(can);

  const canModule = (module: string): boolean => {
    if (isOwner) return true;
    if (permSet.has('*')) return true;
    const prefix = `${module}:`;
    for (const p of permSet) {
      if (p.startsWith(prefix)) return true;
    }
    return false;
  };

  return (
    <PermissionsContext.Provider value={{ permissions: permSet, isOwner, can, canAll, canAny, canModule }}>
      {children}
    </PermissionsContext.Provider>
  );
}

export function usePermissions(): PermissionsContextValue {
  const ctx = useContext(PermissionsContext);
  if (!ctx) {
    // Safe default — هرگز نباید رخ دهد ولی اگر provider نیست همه چی false
    return {
      permissions: new Set(),
      isOwner: false,
      can: () => false,
      canAll: () => false,
      canAny: () => false,
      canModule: () => false,
    };
  }
  return ctx;
}

/** Shorter alias */
export function usePermission(code: string): boolean {
  return usePermissions().can(code);
}
