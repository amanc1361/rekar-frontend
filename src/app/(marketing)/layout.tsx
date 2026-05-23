import { Logo, ThemeToggle } from '@/components/layout';
import Link from 'next/link';
import { MARKETING_NAV_ITEMS, SHELL_COPY } from '@/constants/app';
import { Button } from '@/components/ui';
import { getCurrentUser } from '@/lib/auth/session';

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-primary)] bg-[var(--bg-primary)]/80 backdrop-blur-xl">
        <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Logo size="md" />
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1 md:flex">
              {MARKETING_NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <ThemeToggle />
            {user ? (
              <Link href="/dashboard" className="ms-2">
                <Button variant="primary" size="sm">{SHELL_COPY.dashboard}</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">{SHELL_COPY.login}</Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">{SHELL_COPY.startFree}</Button>
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--border-primary)] py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[var(--text-tertiary)]">
          <Logo size="sm" />
          <div className="flex items-center gap-4">
            {MARKETING_NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-[var(--text-primary)]">
                {item.label}
              </Link>
            ))}
          </div>
          <p>{SHELL_COPY.marketingCopyright}</p>
        </div>
      </footer>
    </div>
  );
}
