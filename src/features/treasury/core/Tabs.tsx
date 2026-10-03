import Link from 'next/link';

/** زبانه‌های پیوندی (همان الگوی زبانه‌های فروشگاه) */
export function LinkTabs({ base, active, tabs }: { base: string; active: string; tabs: { key: string; label: string }[] }) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-[var(--border-primary)]">
      {tabs.map((t) => (
        <Link key={t.key} role="tab" aria-selected={t.key === active} href={`${base}?tab=${t.key}`}
          className={`-mb-px rounded-t-md border-b-2 px-4 py-2 text-sm ${t.key === active
            ? 'border-[var(--color-brand-500,#6366f1)] font-semibold text-[var(--text-primary)]'
            : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>{t.label}</Link>
      ))}
    </div>
  );
}
