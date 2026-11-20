'use client';

import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { useMemo, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ArrowLeft, Pin, PinOff, X } from 'lucide-react';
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

  const [preference, setPreference] = useState<boolean | null>(null);
  const [largeScreen, setLargeScreen] = useState(false);
  const [preview, setPreview] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const keyboardFocus = useRef(false);
  const hovering = useRef(false);
  const pinned = preference ?? largeScreen;
  const compact = !pinned && !preview;

  useEffect(() => {
    const media = window.matchMedia?.('(min-width: 1280px)');
    const update = () => setLargeScreen(media?.matches ?? false);
    update();
    media?.addEventListener('change', update);
    try {
      const saved = localStorage.getItem('rekar.sidebar.pinned');
      if (saved !== null) setPreference(saved === 'true');
    } catch { /* Browser storage can be unavailable. */ }
    return () => { media?.removeEventListener('change', update); clearTimeout(timer.current); };
  }, []);

  const closePreview = () => {
    clearTimeout(timer.current);
    setPreview(false);
    keyboardFocus.current = false;
  };
  const togglePin = () => {
    setPreference(!pinned);
    closePreview();
    try { localStorage.setItem('rekar.sidebar.pinned', String(!pinned)); } catch { /* Session preference still applies. */ }
  };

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
    closePreview();
  }, [pathname, setMobileNavOpen]);

  useEffect(() => {
    if (!mobileNavOpen && (!preview || pinned)) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePreview();
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [mobileNavOpen, pinned, preview, setMobileNavOpen]);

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

      <div className={cn('max-lg:contents lg:shrink-0 print:hidden', pinned ? 'lg:w-64' : 'lg:w-16')}>
      <aside
        tabIndex={-1}
        data-compact={compact || undefined}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          hovering.current = true;
          clearTimeout(timer.current);
          if (!pinned) timer.current = setTimeout(() => setPreview(true), 250);
        }}
        onPointerLeave={() => {
          hovering.current = false;
          clearTimeout(timer.current);
          if (!keyboardFocus.current) timer.current = setTimeout(() => setPreview(false), 250);
        }}
        onFocusCapture={(e) => {
          if (e.target !== e.currentTarget && e.target.matches(':focus-visible')) {
            keyboardFocus.current = true;
            clearTimeout(timer.current);
            setPreview(true);
          }
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            keyboardFocus.current = false;
            if (!hovering.current) closePreview();
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !pinned && !mobileNavOpen) {
            e.currentTarget.focus();
            closePreview();
          }
        }}
        onClick={(e) => {
          if ((e.target as Element).closest('a[href]')) {
            closePreview();
            setMobileNavOpen(false);
          } else if ((e.target as Element).closest('[data-module-toggle]')) {
            clearTimeout(timer.current);
            setPreview(true);
          }
        }}
        className={cn(
          'group/sidebar fixed inset-y-0 start-0 z-40 flex w-64 flex-col overflow-hidden border-e border-[var(--sidebar-border)] bg-[var(--sidebar-bg)]',
          compact ? 'lg:w-16' : 'lg:w-64',
          preview && !pinned && 'lg:shadow-lg',
          'max-lg:z-50 max-lg:transition-transform motion-reduce:transition-none',
          mobileNavOpen ? 'max-lg:translate-x-0' : 'max-lg:invisible max-lg:translate-x-full',
        )}
        aria-label="ناوبری اصلی"
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--sidebar-border)] px-5">
          <div className={compact ? 'lg:hidden' : undefined}><Logo size="md" /></div>
          <button type="button" onClick={togglePin} aria-pressed={pinned} aria-label="باز نگه داشتن سایدبار"
            title={pinned ? 'جمع کردن سایدبار' : 'باز نگه داشتن سایدبار'}
            className="hidden shrink-0 rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] lg:inline-flex">
            {pinned ? <PinOff size={16} /> : <Pin size={16} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
            aria-label="بستن منو"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 lg:group-data-[compact]/sidebar:px-1">
          {isInTenantContext && tenantId ? (
            <TenantNav tenantId={tenantId} pathname={pathname} />
          ) : (
            <GlobalNav pathname={pathname} />
          )}
        </nav>

        {isInTenantContext && tenant ? (
          <TenantSidebarFooter tenant={tenant} />
        ) : (
          <div className="lg:group-data-[compact]/sidebar:hidden p-3 border-t border-[var(--sidebar-border)] text-xs text-[var(--text-tertiary)] text-center">
            {APP_BRAND.name} — {APP_BRAND.tagline}
          </div>
        )}
      </aside>
      </div>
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
        <span className="flex-1 min-w-0 lg:group-data-[compact]/sidebar:hidden">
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
  onToggle,
}: {
  item: AppNavItem;
  active: boolean;
  expanded?: boolean;
  current?: boolean;
  onToggle?: () => void;
}) {
  const accentKey = item.accentKey ?? 'management';
  const accent = MODULE_ACCENTS[accentKey];
  const hasChildren = Boolean(item.children?.length);

  const itemClass = cn(
        'group relative flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors lg:group-data-[compact]/sidebar:justify-center',
        active
          ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)] shadow-xs ring-1 ring-[var(--border-primary)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]',
      );
  const content = (<>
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
      <span className="lg:group-data-[compact]/sidebar:hidden min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge && (
        <span className="lg:group-data-[compact]/sidebar:hidden rounded-full bg-[var(--bg-tertiary)] px-1.5 py-0.5 text-[10px] text-[var(--text-tertiary)]">
          {item.badge}
        </span>
      )}
      {hasChildren && (
        <ChevronLeft
          size={14}
          aria-hidden="true"
          className={cn(
            'lg:group-data-[compact]/sidebar:hidden shrink-0 text-[var(--text-tertiary)] transition-transform',
            expanded && '-rotate-90',
          )}
        />
      )}
    </>);
  if (onToggle) {
    return <button type="button" data-module-toggle aria-label={item.label} aria-expanded={expanded} title={item.label}
      onClick={onToggle} className={cn(itemClass, 'w-full text-start')}>{content}</button>;
  }
  return <Link href={item.href} aria-label={item.badge ? `${item.label} · ${item.badge}` : item.label}
    title={item.label} aria-current={current ? 'page' : undefined} className={itemClass}>{content}</Link>;
}

function TenantNav({ tenantId, pathname }: { tenantId: string; pathname: string }) {
  const [choice, setChoice] = useState<{ path: string; href: string | null } | null>(null);
  useEffect(() => setChoice(null), [pathname]);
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

  // A nested module (for example POS inside storefront) owns the most specific matching route.
  const tenantHome = `/tenants/${tenantId}`;
  let activeItem: AppNavItem | undefined;
  let bestLength = 0;
  for (const section of sections) {
    for (const item of section.items) {
      if (item.badge === 'خرید') continue;
      for (const href of [item.href, ...(item.children ?? []).map((child) => child.href)]) {
        if (href.length > bestLength && (pathname === href || (href !== tenantHome && pathname.startsWith(href + '/')))) {
          activeItem = item;
          bestLength = href.length;
        }
      }
    }
  }

  return (
    <div className="space-y-5">
      {/* Back to tenant list */}
      <Link
        href="/tenants"
        aria-label={SHELL_COPY.tenantList}
        title={SHELL_COPY.tenantList}
        className="mx-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-[var(--text-tertiary)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={12} />
        <span className="lg:group-data-[compact]/sidebar:hidden">{SHELL_COPY.tenantList}</span>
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
            <h2 className="lg:group-data-[compact]/sidebar:hidden mb-2 px-2 text-[10px] font-semibold tracking-[0.08em] text-[var(--text-tertiary)]">
              {section.label}
            </h2>
          )}
          <div className="space-y-1">
            {section.items.map((item) => {
              const active = item === activeItem;
              const showChildren = Boolean(item.children?.length) && (choice?.path === pathname ? choice.href === item.href : active);
              const accentKey = item.accentKey ?? 'management';
              const accent = MODULE_ACCENTS[accentKey];

              return (
                <div key={item.moduleCode ?? item.href}>
                  <SidebarItem
                    item={item}
                    active={active}
                    expanded={showChildren}
                    onToggle={item.children?.length ? () => setChoice({ path: pathname, href: showChildren ? null : item.href }) : undefined}
                    current={pathname === item.href}
                  />

                  {showChildren && (
                    <div
                      className="lg:group-data-[compact]/sidebar:hidden me-3 mt-1.5 space-y-0.5 border-e pe-3"
                      style={{
                        borderColor: `color-mix(in oklch, ${accent.color} 24%, var(--border-primary))`,
                      }}
                    >
                      {!item.children!.some((child) => child.href === item.href) && (
                        <Link href={item.href} className="flex min-h-8 items-center rounded-md px-2.5 text-xs hover:bg-[var(--interactive-hover)]">
                          صفحه {item.label}
                        </Link>
                      )}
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
