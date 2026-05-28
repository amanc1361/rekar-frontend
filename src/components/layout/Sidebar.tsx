'use client';

import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { useMemo } from 'react';
import {
  ChevronLeft, ArrowLeft,
} from 'lucide-react';
import {
  APP_BRAND, GLOBAL_NAV_ITEMS, SHELL_COPY, TENANT_DETAIL_COPY, getTenantNavSections,
} from '@/constants/app';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { useTenantShell, type ShellTenant } from './TenantShellContext';

export function Sidebar() {
  const pathname = usePathname();
  const params = useParams();
  const { tenant } = useTenantShell();

  // Detect if we're inside a tenant
  const tenantId = useMemo(() => {
    if (typeof params?.tenantId === 'string') return params.tenantId;
    const match = pathname.match(/\/tenants\/([0-9a-f-]{36})/);
    return match ? match[1] : null;
  }, [params, pathname]);

  const isInTenantContext = Boolean(tenantId);

  return (
    <aside className="w-64 shrink-0 border-l border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] flex flex-col">
      <div className="h-16 px-5 flex items-center border-b border-[var(--sidebar-border)]">
        <Logo size="md" />
      </div>

      <nav className="flex-1 p-3 overflow-y-auto">
        {isInTenantContext && tenantId ? (
          <TenantNav tenantId={tenantId} pathname={pathname} />
        ) : (
          <GlobalNav pathname={pathname} />
        )}
      </nav>

      {isInTenantContext && tenant ? (
        <TenantSidebarFooter tenant={tenant} />
      ) : (
        <div className="p-3 border-t border-[var(--sidebar-border)] text-xs text-[var(--text-tertiary)] text-center">
          {APP_BRAND.name} — {APP_BRAND.tagline}
        </div>
      )}
    </aside>
  );
}

function TenantSidebarFooter({ tenant }: { tenant: ShellTenant }) {
  const activeFiscalYear = tenant.activeFiscalYearName ?? TENANT_DETAIL_COPY.noActiveFiscalYear;

  return (
    <div className="p-3 justify-center items-center border-t border-[var(--sidebar-border)]">
      <Link
        href="/tenants"
        className="flex items-center gap-2 rounded-md bg-[var(--bg-secondary)] px-3 py-2.5 transition-colors hover:bg-[var(--interactive-hover)]"
        title={`${tenant.name} - ${activeFiscalYear}`}
      >
        {tenant.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tenant.logoUrl}
            alt={tenant.name}
            className="w-6 h-6 rounded object-contain shrink-0"
          />
        ) : null}
        <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
          {tenant.name} - {activeFiscalYear}
        </span>
      </Link>
    </div>
  );
}

function GlobalNav({ pathname }: { pathname: string }) {
  return (
    <div className="space-y-0.5">
      {GLOBAL_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 h-9 px-3 rounded-md text-sm transition-all',
              active
                ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]'
            )}
          >
            <Icon size={16} className="shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function TenantNav({ tenantId, pathname }: { tenantId: string; pathname: string }) {
  const sections = getTenantNavSections(tenantId);

  return (
    <div className="space-y-6">
      {/* Back to tenant list */}
      <Link
        href="/tenants"
        className="flex items-center gap-2 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] px-3 py-1.5 transition-colors"
      >
        <ArrowLeft size={12} />
        {SHELL_COPY.tenantList}
      </Link>

      {sections.map((section, idx) => (
        <div key={idx}>
          {section.label && (
            <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              {section.label}
            </div>
          )}
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === `/tenants/${tenantId}`
                  ? pathname === `/tenants/${tenantId}`
                  : pathname.startsWith(item.href);
              const showChildren = active && item.children && item.children.length > 0;

              return (
                <div key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 h-9 px-3 rounded-md text-sm transition-all relative group',
                      active
                        ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive-hover)]'
                    )}
                  >
                    {active && (
                      <span className="absolute end-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-[var(--color-brand-500)] rounded-s-full" />
                    )}
                    <Icon size={16} className={cn('shrink-0', active && 'text-[var(--color-brand-500)]')} />
                    <span>{item.label}</span>
                  </Link>

                  {showChildren && (
                    <div className="mt-1 me-3 space-y-0.5 border-e border-[var(--border-primary)] pe-3">
                      {item.children!.map((child) => {
                        const ChildIcon = child.icon;
                        const childActive = pathname === child.href || pathname.startsWith(`${child.href}/`);

                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={cn(
                              'flex items-center gap-2 h-8 rounded-md px-2 text-xs transition-colors',
                              childActive
                                ? 'bg-[var(--interactive-hover)] text-[var(--text-primary)] font-medium'
                                : 'text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]'
                            )}
                          >
                            <ChildIcon size={13} className={cn('shrink-0', childActive && 'text-[var(--color-brand-500)]')} />
                            <span className="truncate">{child.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
