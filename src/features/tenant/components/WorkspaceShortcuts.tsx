'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { ModuleAccentKey } from '@/constants/app';
import { ModuleIconBadge } from '@/components/layout/ModuleIconBadge';
import { useTenantShell } from '@/components/layout/TenantShellContext';

export type Shortcut = { href: string; label: string; accent: ModuleAccentKey };
type Usage = Record<string, { count: number; last: number }>;

function readUsage(key: string): Usage {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch { return {}; }
}

export function WorkspaceShortcuts({ tenantId, links, children }: { tenantId: string; links: Shortcut[]; children: ReactNode }) {
  const { userId } = useTenantShell();
  const key = `rekar:shortcuts:v1:${userId}:${tenantId}`;
  const pathname = usePathname();
  const visit = useRef('');
  const [usage, setUsage] = useState<{ key: string; data: Usage } | null>(null);

  useEffect(() => {
    const data = readUsage(key);
    const current = key + ':' + pathname;
    if (visit.current !== current && links.some(link => link.href === pathname)) {
      const count = data[pathname]?.count ?? 0;
      data[pathname] = { count: (Number.isSafeInteger(count) ? count : 0) + 1, last: Date.now() };
      try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Storage may be disabled. */ }
    }
    visit.current = current;
    setUsage({ key, data });
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) setUsage({ key, data: readUsage(key) });
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key, pathname, links]);

  const data = usage?.key === key ? usage.data : {};
  const ranked = [...links].sort((a, b) =>
    (data[b.href]?.count || 0) - (data[a.href]?.count || 0) || (data[b.href]?.last || 0) - (data[a.href]?.last || 0));
  return <>{children}{ranked.length > 0 && <ShortcutDock key={key + pathname} links={ranked.slice(0, 6)} />}</>;
}

function ShortcutDock({ links }: { links: Shortcut[] }) {
  const [open, setOpen] = useState(false);
  const dock = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panelId = useId();

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!dock.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (dock.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div ref={dock} className="fixed bottom-0 left-1/2 z-30 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-col items-center pb-[env(safe-area-inset-bottom)] print:hidden"
      onPointerEnter={event => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOpen(true), 240);
      }}
      onPointerLeave={event => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(timer.current);
        if (!dock.current?.querySelector(':focus-visible')) timer.current = setTimeout(() => setOpen(false), 180);
      }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={panelId}
        onClick={() => { clearTimeout(timer.current); setOpen(current => !current); }}
        className="order-last rounded-t-lg border border-b-0 border-[var(--border-primary)] bg-[var(--bg-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-sm">
        دسترسی سریع
      </button>
      <nav id={panelId} hidden={!open} aria-label="دسترسی سریع"
        className="w-[min(40rem,calc(100vw-1rem))] max-h-[55dvh] overflow-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-2 shadow-lg">
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
          {links.map(link => <Link key={link.href} href={link.href} onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg p-2 text-sm hover:bg-[var(--interactive-hover)] focus-visible:bg-[var(--interactive-hover)]">
            <ModuleIconBadge accentKey={link.accent} size="sm" /><span>{link.label}</span>
          </Link>)}
        </div>
      </nav>
    </div>
  );
}
