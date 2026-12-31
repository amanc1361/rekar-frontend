import type { ReactNode } from 'react';

type AccountingPageContainerProps = {
  children: ReactNode;
  wide?: boolean;
};

export function AccountingPageContainer({ children, wide = false }: AccountingPageContainerProps) {
  return (
    <div className="w-full">
      <div className={wide ? 'w-full px-3 py-4 sm:px-4 lg:px-6' : 'mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8'}>
        {children}
      </div>
    </div>
  );
}
