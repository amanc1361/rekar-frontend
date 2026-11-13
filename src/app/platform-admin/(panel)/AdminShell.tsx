'use client';

import type { ReactNode } from 'react';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, CreditCard, MessageSquare, Settings, LogOut, ShieldCheck, Building2, Menu, X, Tag, LifeBuoy, FileStack, LayoutTemplate, Database } from 'lucide-react';
import { adminLogoutAction } from '@/features/platform-admin/actions';

// گروه‌بندی: چهار آیتم مربوط به فروش قبلاً پراکنده بودند و پیدا کردن
// «کجا قیمت تنظیم کنم؟» سخت بود. گروه بدون عنوان یعنی آیتم مستقل.
const NAV_GROUPS = [
  {
    title: '',
    items: [{ href: '/platform-admin/dashboard', label: 'پیشخوان', icon: LayoutDashboard }],
  },
  {
    title: 'مشتریان',
    items: [
      { href: '/platform-admin/tenants', label: 'شرکت‌ها', icon: Building2 },
      { href: '/platform-admin/users', label: 'کاربران', icon: Users },
      { href: '/platform-admin/contacts', label: 'پیام‌های تماس', icon: MessageSquare },
      { href: '/platform-admin/support', label: 'پشتیبانی شرکت‌ها', icon: LifeBuoy },
    ],
  },
  {
    title: 'فروش و اشتراک',
    items: [
      { href: '/platform-admin/modules', label: 'ماژول‌ها و قیمت‌ها', icon: Tag },
      { href: '/platform-admin/subscriptions', label: 'اشتراک‌ها', icon: CreditCard },
    ],
  },
  {
    title: 'سامانه',
    items: [
	  { href: '/platform-admin/storefront-library', label: 'کتابخانه فروشگاه‌ساز', icon: LayoutTemplate },
      { href: '/platform-admin/tax-catalog', label: 'کاتالوگ شناسه مالیاتی', icon: Database },
      { href: '/platform-admin/accounting-posting', label: 'قالب‌های سند حسابداری', icon: FileStack },
      { href: '/platform-admin/inventory-types', label: 'انواع عملیات انبار', icon: FileStack },
      { href: '/platform-admin/settings', label: 'تنظیمات', icon: Settings },
    ],
  },
];

export function AdminShell({ adminName, buildId, children }: { adminName: string; buildId: string; children: ReactNode }) {
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[var(--bg-secondary)]" dir="rtl">
      {/* backdrop موبایل */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="بستن منو"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — روی دسکتاپ ثابت، روی موبایل کشویی */}
      <aside
        className={[
          'w-64 shrink-0 border-l border-[var(--border-primary)] bg-[var(--bg-elevated)] flex flex-col',
          'max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-50 max-lg:transition-transform max-lg:duration-200',
          mobileOpen ? 'max-lg:translate-x-0' : 'max-lg:translate-x-[100%]',
        ].join(' ')}
      >
        <div className="p-5 border-b border-[var(--border-primary)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-[var(--brand-primary)]" />
            <span className="font-bold text-[var(--text-primary)]">پنل پلتفرم</span>
          </div>
          <button
            type="button"
            aria-label="بستن منو"
            className="lg:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_GROUPS.map((group, gi) => (
            <div key={group.title || `g${gi}`} className={gi > 0 ? 'mt-4' : ''}>
              {group.title && (
                <div className="px-3 pb-1 text-[11px] font-medium text-[var(--text-tertiary)]">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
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
            </div>
          ))}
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
          {/* شناسه‌ی بیلدی که واقعاً روی سرور اجرا می‌شود — برای اینکه معلوم
              باشد آخرین تغییرات دیپلوی شده‌اند یا نسخه‌ی قدیمی سرو می‌شود. */}
          <div className="px-3 pt-2 font-mono text-[10px] text-[var(--text-tertiary)]" dir="ltr" title="build id">
            {buildId}
          </div>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* نوار بالای موبایل با دکمه‌ی منو */}
        <header className="lg:hidden flex items-center gap-3 border-b border-[var(--border-primary)] bg-[var(--bg-elevated)] px-4 py-3">
          <button
            type="button"
            aria-label="باز کردن منو"
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[var(--brand-primary)]" />
            <span className="font-bold text-[var(--text-primary)] text-sm">پنل پلتفرم</span>
          </div>
        </header>

        <main className="flex-1 overflow-auto overflow-x-hidden">
          <div className="max-w-6xl mx-auto p-4 sm:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
