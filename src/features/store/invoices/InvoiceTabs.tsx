'use client';

import { useStorePath } from '@/features/store/workspace';

import Link from 'next/link';
import { INVOICE_TABS, type InvoiceTab } from './tabs';

/** تب‌های «مدیریت فاکتورها» (پیوندی، تا آدرس هر تب قابل بازگشت و اشتراک باشد) */
export function InvoiceTabs({ tenantId, active, tabs = INVOICE_TABS }: { tenantId: string; active: InvoiceTab; tabs?: typeof INVOICE_TABS }) {
  const storePath = useStorePath(tenantId);
  return (
    <div role="tablist" aria-label="نوع فاکتور" className="inline-flex flex-wrap gap-1 rounded-lg bg-[var(--bg-secondary)] p-1">
      {tabs.map((t) => (
        <Link key={t.key} role="tab" aria-selected={t.key === active} href={storePath(`invoices?tab=${t.key}`)}
          className={`flex h-8 items-center gap-1.5 rounded-md px-4 text-sm transition ${t.key === active
            ? 'bg-[var(--bg-primary)] font-medium text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
          {t.label}
          {!t.ready && <span className="text-[10px] text-[var(--text-tertiary)]">به‌زودی</span>}
        </Link>
      ))}
    </div>
  );
}
