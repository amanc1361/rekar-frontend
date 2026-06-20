import type { ReactNode } from 'react';

type AccountingPageContainerProps = {
  children: ReactNode;
};

export function AccountingPageContainer({ children }: AccountingPageContainerProps) {
  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
