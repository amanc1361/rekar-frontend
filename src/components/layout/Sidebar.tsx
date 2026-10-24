'use client';

import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { useMemo, useEffect, useState } from 'react';
import { ChevronLeft, ArrowLeft, X } from 'lucide-react';
import {
  APP_BRAND,
  GLOBAL_NAV_ITEMS,
  MODULE_ACCENTS,
  SHELL_COPY,
  getTenantNavSections,
  type AppNavItem,
} from '@/constants/app';
import { getMyAccessAction } from '@/features/rbac/actions/access';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate, type FeatureGate } from '@/features/subscription/lib/entitlements';
import { canBuySubscription, hasAnyPerm, hasModuleAccess } from '@/features/rbac/lib/modulePerms';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { ModuleIconBadge } from './ModuleIconBadge';
import { useTenantShell, type ShellTenant } from './TenantShellContext';

export function Sidebar() {
  const pathname = usePathname();
  const params = useParams();
  const { tenant, mobileNavOpen, setMobileNavOpen } = useTenantShell();

  // Detect if we're inside a tenant
  const tenantId = useMemo(() => {
    if (typeof params?.tenantId === 'string') return params.tenantId;
    const match = pathname.match(/\/tenants\/([0-9a-f-]{36})/);
    return match ? match[1] : null;
  }, [params, pathname]);

  const isInTenantContext = Boolean(tenantId);

  // بستن خودکار منوی موبایل هنگام تغییر مسیر
  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname, setMobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [mobileNavOpen, setMobileNavOpen]);

  return (
    <>
      {/* پوشش تیره پشت کشوی موبایل */}
      {mobileNavOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          aria-label="بستن منوی ناوبری"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <aside
        className={cn(
          'flex w-64 shrink-0 flex-col border-l border-[var(--sidebar-border)] bg-[var(--sidebar-bg)]',
          // دسکتاپ: ستون ثابت | موبایل: کشوی لغزنده
          'max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-50 max-lg:transition-transform max-lg:duration-200',
          mobileNavOpen ? 'max-lg:translate-x-0' : 'max-lg:translate-x-[100%]',
        )}
        aria-label="ناوبری اصلی"
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--sidebar-border)] px-5">
          <Logo size="md" />
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
            aria-label="بستن منو"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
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
    </>
  );
}

function TenantSidebarFooter({ tenant }: { tenant: ShellTenant }) {
  const selectedId = tenant.selectedFiscalYearId ?? null;
  const selected = (tenant.fiscalYears ?? []).find((fy) => fy.id === selectedId);
  const fyName = selected?.name ?? tenant.activeFiscalYearName ?? '—';

  return (
    <div className="p-3 border-t border-[var(--sidebar-border)]">
      <Link
        href="/tenants"
        className="flex items-center gap-2 rounded-md bg-[var(--bg-secondary)] px-3 py-2.5 transition-colors hover:bg-[var(--interactive-hover)]"
        title={`${tenant.name} — دوره مالی ${fyName}`}
      >
        {tenant.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tenant.logoUrl}
            alt={tenant.name}
            className="w-7 h-7 rounded object-contain shrink-0"
          />
        ) : (
          <span className="w-7 h-7 rounded bg-[var(--bg-tertiary)] flex items-center justify-center text-sm font-bold text-[var(--text-secondary)] shrink-0">
            {tenant.name.charAt(0)}
          </span>
        )}
        <span className="flex-1 min-w-0">
          <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
            {tenant.name}
          </span>
          <span className="block truncate text-xs text-[var(--text-muted)] tabular-nums">
            دوره مالی: {fyName}
          </span>
        </span>
      </Link>
    </div>
  );
}

function GlobalNav({ pathname }: { pathname: string }) {
  return (
    <div className="space-y-1">
      {GLOBAL_NAV_ITEMS.map((item) => {
        const active =
          item.href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(item.href);

        return (
          <SidebarItem
            key={item.href}
            item={item}
            active={active}
          />
        );
      })}
    </div>
  );
}

function SidebarItem({
  item,
  active,
  expanded = false,
  current = active,
}: {
  item: AppNavItem;
  active: boolean;
  expanded?: boolean;
  current?: boolean;
}) {
  const accentKey = item.accentKey ?? 'management';
  const accent = MODULE_ACCENTS[accentKey];
  const hasChildren = Boolean(item.children?.length);

  return (
    <Link
      href={item.href}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'group relative flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors',
        active
          ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-xs ring-1 ring-[var(--border-primary)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]',
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-y-2 end-0 w-0.5 rounded-s-full"
          style={{ backgroundColor: accent.color }}
        />
      )}
      <ModuleIconBadge
        accentKey={accentKey}
        icon={item.icon}
        active={active}
        size="sm"
      />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge && (
        <span className="rounded-full bg-[var(--bg-tertiary)] px-1.5 py-0.5 text-[10px] text-[var(--text-tertiary)]">
          {item.badge}
        </span>
      )}
      {hasChildren && (
        <ChevronLeft
          size={14}
          aria-hidden="true"
          className={cn(
            'shrink-0 text-[var(--text-tertiary)] transition-transform',
            expanded && '-rotate-90',
          )}
        />
      )}
    </Link>
  );
}

function TenantNav({ tenantId, pathname }: { tenantId: string; pathname: string }) {
  const allSections = useMemo(() => getTenantNavSections(tenantId), [tenantId]);
  const [gate, setGate] = useState<FeatureGate | null>(null);
  const [access, setAccess] = useState<{ permissions: Set<string>; isOwner: boolean } | null>(null);

  // Refresh on navigation and when returning from the admin tab after a grant.
  useEffect(() => {
    let active = true;
    const load = () => {
      getMyEntitlementsAction(tenantId).then((r) => {
        if (!active) return;
        setGate(buildFeatureGate(r.status === 'success' ? r.data : null));
      }).catch(() => active && setGate(buildFeatureGate(null)));
      getMyAccessAction(tenantId).then((a) => active && setAccess({ permissions: new Set(a.permissions), isOwner: a.isOwner }))
        .catch(() => active && setAccess({ permissions: new Set(), isOwner: false }));
    };
    load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [tenantId, pathname]);
  // نمایش بر اساس نقش (هم‌سو با Backend): ماژول با دست‌کم یک مجوز آن؛ گزینه‌ی مدیریتی با مجوز خودش.
  // ماژول خریداری‌نشده فقط برای مالک/دارنده‌ی مجوز خرید، با برچسب «خرید» و پیوند به خرید ماژول.
  // تا تأیید دسترسی، گزینه‌های نیازمند دسترسی پنهان‌اند.
  const sections = useMemo(() => {
    const allowed = (it: { perm?: string; ownerOnly?: boolean }) => (it.ownerOnly ? !!access?.isOwner : hasAnyPerm(access, it.perm));
    const buyer = canBuySubscription(access);
    return allSections.map((sec) => ({
      ...sec,
      items: sec.items.flatMap((it) => {
        if (!allowed(it)) return [];
        if (!it.moduleCode) {
          return [it.children ? { ...it, children: it.children.filter((c) => allowed(c) && (!gate?.loaded || gate.isFeatureEnabled(c.featureCode))) } : it];
        }
        if (it.moduleCode === 'RETAIL' && !gate?.loaded) return [];
        const enabled = !gate || !gate.loaded || gate.isModuleEnabled(it.moduleCode);
        if (!enabled) {
          // خاموش سراسری در پلتفرم: هیچ‌جا (حتی با برچسب خرید) نمایش داده نمی‌شود؛ خریداری‌نشده: برای خریدار با برچسب «خرید»
          if (gate?.isGloballyOff(it.moduleCode)) return [];
          return buyer ? [{ ...it, href: `/tenants/${tenantId}/subscription/modules`, badge: 'خرید', children: [] }] : [];
        }
        if (!hasModuleAccess(access, it.moduleCode)) return [];
        return [it.children
          ? { ...it, children: it.children.filter((c) => allowed(c) && (!gate?.loaded || gate.isFeatureEnabled(c.featureCode))) }
          : it];
      }),
    })).filter((sec) => sec.items.length > 0);
  }, [allSections, gate, access, tenantId]);

  return (
    <div className="space-y-5">
      {/* Back to tenant list */}
      <Link
        href="/tenants"
        className="mx-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-[var(--text-tertiary)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={12} />
        {SHELL_COPY.tenantList}
      </Link>

      {sections.map((section, idx) => (
        <section
          key={`${section.kind ?? 'section'}-${idx}`}
          className={cn(
            section.kind === 'management' &&
              'border-t border-[var(--sidebar-border)] pt-5',
          )}
        >
          {section.label && (
            <h2 className="mb-2 px-2 text-[10px] font-semibold tracking-[0.08em] text-[var(--text-tertiary)]">
              {section.label}
            </h2>
          )}
          <div className="space-y-1">
            {section.items.map((item) => {
              const active =
                item.href === `/tenants/${tenantId}`
                  ? pathname === `/tenants/${tenantId}`
                  : pathname.startsWith(item.href);
              const showChildren = active && item.children && item.children.length > 0;
              const accentKey = item.accentKey ?? 'management';
              const accent = MODULE_ACCENTS[accentKey];

              return (
                <div key={item.href}>
                  <SidebarItem
                    item={item}
                    active={active}
                    expanded={Boolean(showChildren)}
                    current={pathname === item.href}
                  />

                  {showChildren && (
                    <div
                      className="me-3 mt-1.5 space-y-0.5 border-e pe-3"
                      style={{
                        borderColor: `color-mix(in oklch, ${accent.color} 24%, var(--border-primary))`,
                      }}
                    >
                      {item.children!.map((child) => {
                        const ChildIcon = child.icon;
                        const childActive = pathname === child.href || pathname.startsWith(`${child.href}/`);

                        if (child.disabled) {
                          return (
                            <span key={child.href} aria-disabled="true" title="به‌زودی"
                              className="relative flex min-h-8 cursor-not-allowed items-center gap-2 rounded-md px-2.5 text-xs text-[var(--text-tertiary)] opacity-60">
                              <ChildIcon size={13} className="shrink-0" />
                              <span className="truncate">{child.label}</span>
                              <span className="ms-auto shrink-0 text-[10px]">به‌زودی</span>
                            </span>
                          );
                        }
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            aria-current={childActive ? 'page' : undefined}
                            className={cn(
                              'relative flex min-h-8 items-center gap-2 rounded-md px-2.5 text-xs transition-colors',
                              childActive
                                ? 'bg-[var(--interactive-hover)] font-medium text-[var(--text-primary)]'
                                : 'text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]',
                            )}
                          >
                            <ChildIcon
                              size={13}
                              className="shrink-0"
                              style={childActive ? { color: accent.color } : undefined}
                            />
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
        </section>
      ))}
    </div>
  );
}
