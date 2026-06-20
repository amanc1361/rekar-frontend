'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Package, FileText, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
  { href: '/v/home', label: 'خانه', icon: Home },
  { href: '/v/customers', label: 'مشتری‌ها', icon: Users },
  { href: '/v/catalog', label: 'کاتالوگ', icon: Package },
  { href: '/v/documents', label: 'سفارش‌ها', icon: FileText },
  { href: '/v/me', label: 'حساب', icon: User },
];

export function VisitorBottomNav() {
  const path = usePathname();
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-primary)] border-t border-[var(--border-primary)] pb-[env(safe-area-inset-bottom)]"
      dir="rtl"
    >
      <div className="grid grid-cols-5">
        {items.map((it) => {
          const Icon = it.icon;
          const active = path?.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 py-2.5 text-xs transition-colors',
                active
                  ? 'text-[var(--primary)] font-medium'
                  : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 2} />
              <span>{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
