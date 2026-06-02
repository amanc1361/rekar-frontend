'use client';

import { useState, useEffect, useRef } from 'react';
import { LogOut, ChevronDown, User as UserIcon, Settings } from 'lucide-react';
import Link from 'next/link';
import { SHELL_COPY } from '@/constants/app';
import { Avatar } from '@/components/ui';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from '@/features/notification/components/NotificationBell';
import { logoutAction } from '@/features/auth/actions';
import type { User } from '@/types/api';

type TopbarProps = {
  user: User;
};

export function Topbar({ user }: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [menuOpen]);

  return (
    <header className="h-16 shrink-0 border-b border-[var(--border-primary)] bg-[var(--bg-primary)] px-6 flex items-center justify-between">
      <div className="flex-1" />

      <div className="flex items-center gap-1">
        <NotificationBell />
        <ThemeToggle />

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 ps-1 pe-2.5 h-9 rounded-md hover:bg-[var(--interactive-hover)] transition-colors"
          >
            <Avatar src={user.avatar_url} name={user.full_name} size={28} />
            <div className="text-end leading-tight">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {user.full_name}
              </p>
            </div>
            <ChevronDown
              size={14}
              className={`text-[var(--text-tertiary)] transition-transform ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {menuOpen && (
            <div className="absolute end-0 top-full mt-2 w-64 z-30 bg-[var(--bg-elevated)] border border-[var(--border-primary)] rounded-xl shadow-lg overflow-hidden animate-in">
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
                  className="flex items-center gap-2.5 px-3 h-9 text-sm text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] rounded-md transition-colors"
                >
                  <UserIcon size={14} />
                  {SHELL_COPY.profile}
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 h-9 text-sm text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] rounded-md transition-colors"
                >
                  <Settings size={14} />
                  {SHELL_COPY.dashboard}
                </Link>
              </div>

              <div className="p-1 border-t border-[var(--border-primary)]">
                <form action={logoutAction}>
                  <button
                    type="submit"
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
