import { Logo, ThemeToggle } from '@/components/layout';
import Link from 'next/link';
import { MARKETING_NAV_ITEMS, SHELL_COPY } from '@/constants/app';
import type { Metadata } from 'next';
import { MarketingAuthActions } from '@/components/marketing/MarketingAuthActions';
import {
  organizationJsonLd,
  safeJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
} from '@/lib/seo';

const ENAMAD_IMG_OFFICIAL_ATTRIBUTES = {
  code: 'IT5TDxG74JdZgHV3UicOzY2gC8rDe6si',
};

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd([organizationJsonLd, websiteJsonLd, softwareApplicationJsonLd]),
        }}
      />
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
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {MARKETING_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <a
            referrerPolicy="origin"
            target="_blank"
            rel="noopener noreferrer"
            href="https://trustseal.enamad.ir/?id=6297172&Code=IT5TDxG74JdZgHV3UicOzY2gC8rDe6si"
            className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--color-brand-500)]/40 lg:mx-0 lg:ms-auto"
            aria-label="نماد اعتماد الکترونیکی ریکار"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              referrerPolicy="origin"
              src="https://trustseal.enamad.ir/logo.aspx?id=6297172&Code=IT5TDxG74JdZgHV3UicOzY2gC8rDe6si"
              alt="نماد اعتماد الکترونیکی ریکار"
              width={64}
              height={64}
              loading="lazy"
              style={{ cursor: 'pointer' }}
              className="max-h-full max-w-full object-contain"
              {...ENAMAD_IMG_OFFICIAL_ATTRIBUTES}
            />
          </a>
        </div>
      </footer>
    </div>
  );
}
