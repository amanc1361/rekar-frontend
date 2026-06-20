import type { ReactNode } from 'react';

type DashboardPageContainerProps = {
  children: ReactNode;
};

export function DashboardPageContainer({ children }: DashboardPageContainerProps) {
  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
