import type { ReactNode } from 'react';

type DashboardPageContainerProps = {
  children: ReactNode;
  wide?: boolean;
};

export function DashboardPageContainer({ children, wide }: DashboardPageContainerProps) {
  return (
    <div className="w-full">
      <div className={wide ? 'mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-6' : 'mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8'}>
        {children}
      </div>
    </div>
  );
}
