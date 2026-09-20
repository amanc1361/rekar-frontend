import type { ReactNode } from 'react';

type TenantModulePageContainerProps = {
  children: ReactNode;
  /**
   * صفحه‌های داده‌محور (مثل فرم فاکتور) که ردیف‌هایشان باید از تمام عرض
   * نمایشگر استفاده کنند. حاشیه‌ها هم کم‌تر می‌شود تا جای بیش‌تری بماند.
   */
  wide?: boolean;
};

export function TenantModulePageContainer({ children, wide }: TenantModulePageContainerProps) {
  return (
    <main className="w-full">
      <div
        className={
          wide
            ? 'mx-auto w-full max-w-[1800px] px-3 py-4 sm:px-4 lg:px-6'
            : 'mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8'
        }
      >
        {children}
      </div>
    </main>
  );
}
