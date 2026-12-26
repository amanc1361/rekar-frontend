import { Logo, ThemeToggle } from '@/components/layout';
import Link from 'next/link';
import { MARKETING_NAV_ITEMS, SHELL_COPY } from '@/constants/app';
import type { Metadata } from 'next';
import { MarketingAuthActions } from '@/components/marketing/MarketingAuthActions';
import { EnamadSeal } from '@/components/marketing/EnamadSeal';
import { marketingPages } from '@/lib/marketing-pages';
import packageJson from '../../../package.json';

export const metadata: Metadata = {
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-[var(--bg-primary)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-primary)] bg-[var(--bg-primary)]/88 shadow-sm backdrop-blur-xl">
        <nav className="mx-auto flex h-[4.5rem] max-w-[1240px] items-center justify-between px-4 sm:px-6">
          <Logo size="md" />
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1 lg:flex">
              {MARKETING_NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <ThemeToggle />
            <MarketingAuthActions
              dashboardLabel={SHELL_COPY.dashboard}
              loginLabel={SHELL_COPY.login}
              startFreeLabel={SHELL_COPY.startFree}
            />
          </div>
        </nav>
      </header>

      <main className="min-w-0 flex-1">{children}</main>

      <footer className="border-t border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-10 sm:px-6">
        <div className="mx-auto grid max-w-[1240px] items-center gap-8 text-sm text-[var(--text-secondary)] sm:grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex flex-col items-center gap-3 sm:items-start">
            <Logo size="sm" />
            <p>{SHELL_COPY.marketingCopyright}</p>
            <p className="text-xs">نسخه {packageJson.version} · ساخت {process.env.NEXT_PUBLIC_APP_BUILD?.slice(0, 7)}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link href="/pricing" className="rounded-lg px-3 py-2 transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]">تعرفه‌ها</Link>
            {Object.values(marketingPages).map((item) => (
              <Link key={item.path} href={item.path} className="rounded-lg px-3 py-2 transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]">{item.label}</Link>
            ))}
            {MARKETING_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
              >
                {item.label}
              </Link>
            ))}
            <Link href="/terms" className="rounded-lg px-3 py-2 transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]">شرایط استفاده</Link>
          </div>

          <EnamadSeal />
        </div>
      </footer>
    </div>
  );
}
