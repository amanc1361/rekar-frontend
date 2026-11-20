import { Suspense, type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import type { User } from '@/types/api';
import { TenantShellProvider } from './TenantShellContext';
import { CommandPalette } from './CommandPalette';
import { InstallPrompt } from './InstallPrompt';
import { WorkspaceTabs } from './WorkspaceTabs';
import { QuickViewProvider } from '@/features/quickview/QuickViewProvider';

type DashboardShellProps = {
  user: User;
  children: ReactNode;
};

export function DashboardShell({ user, children }: DashboardShellProps) {
  return (
    <TenantShellProvider userId={user.id}>
      <CommandPalette />
      <InstallPrompt />
      <a
        href="#dashboard-main"
        className="fixed start-4 top-2 z-[60] -translate-y-16 rounded-md bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] shadow-lg transition-transform focus:translate-y-0"
      >
        رفتن به محتوای اصلی
      </a>
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar user={user} />
          {/* useSearchParams در کامپوننت کلاینت به Suspense نیاز دارد */}
          <Suspense fallback={null}>
            <WorkspaceTabs />
          </Suspense>
          <QuickViewProvider>
          <main
            id="dashboard-main"
            className="flex-1 overflow-x-hidden overflow-y-auto bg-[var(--bg-primary)]"
          >
            {children}
          </main>
          </QuickViewProvider>
        </div>
      </div>
    </TenantShellProvider>
  );
}
