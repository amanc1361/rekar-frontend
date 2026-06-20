import type { ReactNode } from 'react';

type TenantModulePageContainerProps = {
  children: ReactNode;
};

export function TenantModulePageContainer({ children }: TenantModulePageContainerProps) {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </div>
    </main>
  );
}
