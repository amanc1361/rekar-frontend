'use client';

import { useState, useEffect, useRef } from 'react';
import { LogOut, ChevronDown, User as UserIcon, Settings, Search, Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  getModuleAccentKeyFromPath,
  MODULE_ACCENTS,
  SHELL_COPY,
} from '@/constants/app';
import { Avatar } from '@/components/ui';
import { setPrintContext } from '@/components/print/sheet/PrintSheet';
import { DisplaySettings } from './DisplaySettings';
import { ThemeToggle } from './ThemeToggle';
import { ModuleIconBadge } from './ModuleIconBadge';
import { NotificationBell } from '@/features/notification/components/NotificationBell';
import { useTenantShell } from './TenantShellContext';
import { TopbarFiscalYearSwitcher } from './TopbarFiscalYearSwitcher';
import { logoutAction } from '@/features/auth/actions';
import { clearDraftsForUser } from '@/lib/drafts/useFormDraft';
import { clearWorkspaceTabs } from './WorkspaceTabs';
import type { User } from '@/types/api';

type TopbarProps = {
  user: User;
};

export function Topbar({ user }: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  // «تهیه‌کننده» در پانویس همه‌ی چاپ‌ها
  useEffect(() => { setPrintContext({ user: user.full_name }); }, [user.full_name]);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const { tenant, setMobileNavOpen } = useTenantShell();
  const moduleAccentKey = getModuleAccentKeyFromPath(pathname);
  const moduleAccent = MODULE_ACCENTS[moduleAccentKey];

  useEffect(() => {
    function handleClickOutside(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    if (menuOpen) {
      document.addEventListener('pointerdown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('pointerdown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-1.5 border-b border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 sm:gap-2 sm:px-4 xl:px-6">
      {/* دکمه منوی موبایل */}
      <button
        type="button"
        onClick={() => setMobileNavOpen(true)}
        className="lg:hidden p-2 -ms-1 rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] shrink-0"
        aria-label="باز کردن منو"
      >
        <Menu size={20} />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Link href={tenant ? `/tenants/${tenant.id}` : '/dashboard'} title="رفتن به میز کار" className="hidden min-w-0 items-center gap-2 rounded-md hover:bg-[var(--interactive-hover)] xl:flex">
          <ModuleIconBadge accentKey={moduleAccentKey} size="sm" />
          <div className="min-w-0">
            <span className="block text-[10px] leading-none text-[var(--text-tertiary)]">
              میز کار
            </span>
            <span className="mt-1 block truncate text-xs font-medium text-[var(--text-primary)]">
              {moduleAccent.label}
            </span>
          </div>
          <div
            className="mx-2 h-6 w-px bg-[var(--border-primary)]"
            aria-hidden="true"
          />
        </Link>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('rekar:open-search'))}
          className="flex h-9 w-9 items-center gap-2 rounded-lg border border-[var(--border-primary)] px-2.5 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-secondary)] sm:w-full sm:max-w-xs sm:px-3"
          aria-label="باز کردن جستجو"
        >
          <Search size={15} className="shrink-0" />
          <span className="hidden flex-1 truncate text-start sm:block">جستجو...</span>
          <kbd className="hidden rounded border border-[var(--border-primary)] px-1.5 py-0.5 text-[10px] lg:inline">
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <TopbarFiscalYearSwitcher />
        <div className="w-px h-5 bg-[var(--border-primary)] mx-1 hidden sm:block" aria-hidden="true" />
        <NotificationBell />
        <ThemeToggle />
        <DisplaySettings key={user.id} userId={user.id} />

        <div ref={menuRef} className="relative">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-9 items-center gap-2 rounded-md px-1 transition-colors hover:bg-[var(--interactive-hover)] md:pe-2.5"
            aria-label="منوی حساب کاربری"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls="topbar-user-menu"
          >
            <Avatar src={user.avatar_url} name={user.full_name} size={28} />
            <div className="hidden text-end leading-tight md:block">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {user.full_name}
              </p>
            </div>
            <ChevronDown
              size={14}
              className={`hidden text-[var(--text-tertiary)] transition-transform md:block ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {menuOpen && (
            <div
              id="topbar-user-menu"
              role="menu"
              className="animate-in absolute end-0 top-full z-30 mt-2 w-[min(16rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-lg"
            >
              <div className="p-4 border-b border-[var(--border-primary)] flex items-center gap-3">
                <Avatar src={user.avatar_url} name={user.full_name} size={40} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">{user.full_name}</p>
                  <p className="text-xs text-[var(--text-tertiary)] tabular-nums truncate" dir="ltr">
                    {user.phone}
                  </p>
                </div>
              </div>

              <div className="p-1">
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3 h-9 text-sm text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] rounded-md transition-colors"
                >
                  <UserIcon size={14} />
                  {SHELL_COPY.profile}
                </Link>
                <Link
                  href={tenant ? `/tenants/${tenant.id}` : '/dashboard'}
                  onClick={() => setMenuOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3 h-9 text-sm text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] rounded-md transition-colors"
                >
                  <Settings size={14} />
                  {SHELL_COPY.dashboard}
                </Link>
              </div>

              <div className="p-1 border-t border-[var(--border-primary)]">
                <form action={logoutAction} onSubmit={() => { clearDraftsForUser(user.id); clearWorkspaceTabs(); }}>
                  <button
                    type="submit"
                    role="menuitem"
                    className="w-full flex items-center gap-2.5 px-3 h-9 text-sm text-[var(--danger)] hover:bg-[var(--interactive-hover)] rounded-md transition-colors"
                  >
                    <LogOut size={14} />
                    {SHELL_COPY.logout}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
