'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ModuleAccentKey } from '@/constants/app';
import { ModuleIconBadge } from '@/components/layout/ModuleIconBadge';
import { useTenantShell } from '@/components/layout/TenantShellContext';

export type Shortcut = { href: string; label: string; accent: ModuleAccentKey };
type Usage = Record<string, { count: number; last: number }>;
const Shortcuts = createContext<Shortcut[]>([]);

function readUsage(key: string): Usage {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch { return {}; }
}

export function WorkspaceShortcuts({ tenantId, links, children }: { tenantId: string; links: Shortcut[]; children: ReactNode }) {
  const { userId } = useTenantShell();
  const key = `rekar:shortcuts:v1:${userId}:${tenantId}`;
  const [usage, setUsage] = useState<{ key: string; data: Usage } | null>(null);

  useEffect(() => {
    const allowed = new Set(links.map(link => link.href));
    const reload = () => setUsage({ key, data: readUsage(key) });
    reload();
    function record(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.target.closest('button')) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.origin !== location.origin) return;
      const tab = new URL(link.href).searchParams.get('tab');
      const href = tab && allowed.has(link.pathname + '?tab=' + tab) ? link.pathname + '?tab=' + tab : link.pathname;
      if (!allowed.has(href)) return;
      const data = readUsage(key);
      const previous = data[href]?.count;
      data[href] = { count: (Number.isSafeInteger(previous) ? previous : 0) + 1, last: Date.now() };
      try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Storage may be disabled. */ }
      setUsage({ key, data });
    }
    function sync(event: StorageEvent) { if (event.key === key || event.key === null) reload(); }
    document.addEventListener('click', record, true);
    window.addEventListener('storage', sync);
    return () => {
      document.removeEventListener('click', record, true);
      window.removeEventListener('storage', sync);
    };
  }, [key, links]);

  const data = usage?.key === key ? usage.data : {};
  const ranked = [...links].sort((a, b) =>
    (data[b.href]?.count || 0) - (data[a.href]?.count || 0) || (data[b.href]?.last || 0) - (data[a.href]?.last || 0));
  return <Shortcuts.Provider value={ranked}>{children}</Shortcuts.Provider>;
}

export function QuickAccessPanel() {
  const links = useContext(Shortcuts).slice(0, 6);
  if (!links.length) return null;
  return (
    <section className="mb-5 rounded-xl border border-[var(--border-primary)] p-3 sm:p-4" aria-label="دسترسی سریع">
      <h2 className="mb-2 text-sm font-semibold">دسترسی سریع</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {links.map(link => <Link key={link.href} href={link.href} className="flex min-w-0 items-center gap-2 rounded-lg bg-[var(--bg-secondary)] p-2 text-sm hover:bg-[var(--interactive-hover)]">
          <ModuleIconBadge accentKey={link.accent} size="sm" /><span>{link.label}</span>
        </Link>)}
      </div>
    </section>
  );
}
