'use client';

import type { ReactNode } from 'react';
import { useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, CreditCard, Package, MessageSquare, Settings, LogOut, ShieldCheck,
} from 'lucide-react';
import { adminLogoutAction } from '@/features/platform-admin/actions';

const NAV = [
  { href: '/platform-admin/dashboard', label: 'داشبورد', icon: LayoutDashboard },
  { href: '/platform-admin/users', label: 'کاربران', icon: Users },
  { href: '/platform-admin/plans', label: 'پلن‌ها و ماژول‌ها', icon: Package },
  { href: '/platform-admin/subscriptions', label: 'اشتراک‌ها', icon: CreditCard },
  { href: '/platform-admin/contacts', label: 'پیام‌های تماس', icon: MessageSquare },
  { href: '/platform-admin/settings', label: 'تنظیمات', icon: Settings },
];

export function AdminShell({ adminName, children }: { adminName: string; children: ReactNode }) {
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <div className="min-h-screen flex bg-[var(--bg-secondary)]" dir="rtl">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-l border-[var(--border-primary)] bg-[var(--bg-elevated)] flex flex-col">
        <div className="p-5 border-b border-[var(--border-primary)]">
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-[var(--brand-primary)]" />
            <span className="font-bold text-[var(--text-primary)]">پنل پلتفرم</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? 'bg-[var(--brand-primary)]/10 text-[var(--brand-primary)] font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-primary)]">
          <div className="px-3 py-2 text-xs text-[var(--text-tertiary)]">
            {adminName}
          </div>
          <button
            onClick={() => startTransition(() => adminLogoutAction())}
            disabled={pending}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--brand-danger)] hover:bg-[var(--brand-danger)]/10 transition-colors"
          >
            <LogOut size={18} />
            خروج
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">{children}</div>
      </main>
    </div>
  );
}
