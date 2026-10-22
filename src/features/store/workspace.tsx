'use client';

import { createContext, useContext } from 'react';

const RetailWorkspace = createContext(false);
export function StoreRetailWorkspace({ children }: { children: React.ReactNode }) {
  return <RetailWorkspace.Provider value={true}>{children}</RetailWorkspace.Provider>;
}
export function useRetailWorkspace() { return useContext(RetailWorkspace); }
export function storeWorkspacePath(tenantId: string, path: string, retail: boolean) {
  if (!retail) return `/tenants/${tenantId}/store/${path}`;
  return `/retail/${tenantId}/${path.replace(/^parties(?=\/|$)/, 'customers')}`;
}
export function useStorePath(tenantId: string) {
  const retail = useRetailWorkspace();
  return (path: string) => storeWorkspacePath(tenantId, path, retail);
}
