import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import type { User } from '@/types/api';
import { TenantShellProvider } from './TenantShellContext';

type DashboardShellProps = {
  user: User;
  children: ReactNode;
};

export function DashboardShell({ user, children }: DashboardShellProps) {
  return (
    <TenantShellProvider>
      <div className="min-h-screen flex">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Topbar user={user} />
          <main className="flex-1 overflow-y-auto bg-[var(--bg-primary)]">
            {children}
          </main>
        </div>
      </div>
    </TenantShellProvider>
  );
}
