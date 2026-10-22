'use client';

import Link from 'next/link';
import { StoreRetailWorkspace } from '@/features/store/workspace';
import { usePathname } from 'next/navigation';
import { ArrowRight, Home, Store } from 'lucide-react';
import { RETAIL_AREAS, retailBase, type RetailArea } from './access';

export function RetailShell({ tenantId, tenantName, userName, areas, children }: {
  tenantId: string; tenantName: string; userName: string; areas: RetailArea[]; children: React.ReactNode;
}) {
  const pathname = usePathname();
  const base = retailBase(tenantId);
  const links = [{ href: base, label: 'خانه فروشگاه' }, ...areas.filter((key) => key !== 'registers').map((key) => ({ href: `${base}/${RETAIL_AREAS[key].path}`, label: RETAIL_AREAS[key].label })), { href: `${base}/setup`, label: 'آماده‌سازی' }];
  return <StoreRetailWorkspace><div className="min-h-screen bg-[var(--bg-secondary)] text-[var(--text-primary)]">
    <header className="border-b border-[var(--border-primary)] bg-[var(--bg-primary)]">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8">
        <Link href={base} className="flex items-center gap-3"><span className="rounded-xl bg-emerald-700 p-2.5 text-white"><Store size={24} /></span>
          <span><span className="block text-lg font-bold">{tenantName}</span><span className="block text-xs text-[var(--text-secondary)]">ریکار فروشگاهی</span></span></Link>
        <div className="flex items-center gap-4 text-xs"><span className="hidden sm:inline">{userName}</span>
          <Link href="/retail" className="text-[var(--text-secondary)] hover:underline">انتخاب فروشگاه</Link>
          <Link href={`/tenants/${tenantId}`} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-primary)] px-3 py-2"><ArrowRight size={14} /> محیط کامل</Link></div>
      </div>
      <nav aria-label="منوی فروشگاهی" className="mx-auto flex max-w-[1600px] gap-2 overflow-x-auto px-4 pb-3 md:flex-wrap md:px-8">
        {links.map(({ href, label }) => {
          const active = pathname === href || (href !== base && pathname.startsWith(`${href}/`));
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined}
            className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium ${active ? 'bg-emerald-700 text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'}`}>{href === base && <Home size={15} className="me-1 inline" />}{label}</Link>;
        })}
      </nav>
    </header>
    <main id="retail-content" className="mx-auto max-w-[1600px] p-4 md:p-8">{children}</main>
    <footer className="mx-auto max-w-[1600px] px-4 pb-5 text-xs text-[var(--text-tertiary)] md:px-8">مبالغ این محیط به ریال نمایش داده می‌شوند.</footer>
  </div></StoreRetailWorkspace>;
}
