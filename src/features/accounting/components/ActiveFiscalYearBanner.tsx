'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, AlertTriangle } from 'lucide-react';
import { useActiveFiscalYear } from '../hooks/active_fiscal_year';
import { formatJalali, isoToJalali } from '@/lib/utils/jalali';

type Props = {
  tenantId: string;
};

function formatJalaliDate(isoDate: string): string {
  const jalaliDate = isoToJalali(isoDate);
  return jalaliDate ? formatJalali(jalaliDate) : isoDate;
}

/**
 * ActiveFiscalYearBanner — نمایش دوره مالی فعال در بالای صفحات حسابداری
 *
 * - وقتی دوره مالی فعال وجود ندارد: هشدار با CTA به ساخت
 * - وقتی هست: نمایش نام و دوره
 */
export function ActiveFiscalYearBanner({ tenantId }: Props) {
  const { fiscalYear } = useActiveFiscalYear();
  const pathname = usePathname();
  const journalPage = /\/accounting\/journal(?:\/|$)/.test(pathname);

  if (!fiscalYear) {
    return (
      <div className={journalPage ? 'w-full px-3 pt-3 sm:px-4 lg:px-6' : 'max-w-7xl mx-auto px-4 pt-3'}>
        <div className="rounded-md border border-[var(--warning)] bg-[var(--warning-bg)] p-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-[var(--warning)] shrink-0" />
            <p className="text-sm text-[var(--text-primary)]">
              <strong>دوره مالی فعالی تعریف نشده است.</strong>
              <span className="text-[var(--text-secondary)] ms-1">
                برای ثبت سند، ابتدا یک دوره مالی بسازید.
              </span>
            </p>
          </div>
          <Link
            href={`/tenants/${tenantId}/accounting/fiscal-years`}
            className="text-sm text-[var(--text-primary)] hover:underline font-medium shrink-0"
          >
            ساخت دوره مالی →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={journalPage ? 'w-full px-3 pt-3 sm:px-4 lg:px-6' : 'max-w-7xl mx-auto px-12 pt-3'}>
      <div className="rounded-md bg-[var(--bg-secondary)] border border-[var(--border-secondary)] shadow-sm px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[var(--bg-tertiary)] border border-[var(--border-primary)] shrink-0">
            <Calendar size={16} className="text-[var(--text-primary)]" />
          </span>
          <span>دوره مالی فعال:</span>
          <span className="rounded-md bg-[var(--bg-primary)] border border-[var(--border-primary)] px-2 py-1 font-semibold text-[var(--text-primary)]">
            {fiscalYear.name}
          </span>
          <span className="text-[var(--text-tertiary)] tabular-nums" dir="ltr">
            ({formatJalaliDate(fiscalYear.start_date)} → {formatJalaliDate(fiscalYear.end_date)})
          </span>
        </div>
        <Link
          href={`/tenants/${tenantId}/accounting/fiscal-years`}
          className="rounded-md border border-[var(--border-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-secondary)] hover:text-[var(--text-primary)]"
        >
          مدیریت دوره های مالی
        </Link>
      </div>
    </div>
  );
}
