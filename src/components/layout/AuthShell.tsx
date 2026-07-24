import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  Building2,
  MonitorSmartphone,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { SHELL_COPY } from '@/constants/app';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

type AuthShellProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
};

const AUTH_BENEFITS: readonly {
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    title: 'مدیریت چندشرکتی',
    description: 'اطلاعات و دسترسی هر شرکت را جدا و منظم نگه دارید.',
    icon: Building2,
  },
  {
    title: 'ماژول‌های هماهنگ',
    description: 'فروش، خرید، انبار و خزانه‌داری را همراه با اثر مالی آن‌ها پیش ببرید.',
    icon: Workflow,
  },
  {
    title: 'کنترل دسترسی',
    description: 'نقش اعضای تیم و سطح دسترسی آن‌ها را مدیریت کنید.',
    icon: ShieldCheck,
  },
  {
    title: 'بدون نیاز به نصب',
    description: 'از مرورگر وارد شوید و روی دستگاه‌های مختلف ادامه دهید.',
    icon: MonitorSmartphone,
  },
];

export function AuthShell({ title, subtitle, eyebrow, children, footer }: AuthShellProps) {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[var(--bg-primary)]">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_82%_18%,color-mix(in_oklch,var(--color-brand-500)_12%,transparent),transparent_30%),radial-gradient(circle_at_12%_82%,color-mix(in_oklch,var(--accent)_10%,transparent),transparent_28%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.12] [background-image:radial-gradient(var(--border-secondary)_0.7px,transparent_0.7px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]"
        aria-hidden="true"
      />

      <header className="relative mx-auto flex h-[4.5rem] w-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <Logo size="md" />
        <ThemeToggle />
      </header>

      <main className="relative flex flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="mx-auto grid w-full max-w-[1120px] items-stretch gap-8 lg:grid-cols-[0.92fr_1.08fr]">
          <div className="flex items-center justify-center">
            <div className="w-full max-w-[30rem] animate-in">
              <div className="rounded-[1.5rem] border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-xl sm:p-8">
                <div className="mb-8">
                  {eyebrow && (
                    <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--color-brand-500)]/15 bg-[color-mix(in_oklch,var(--color-brand-500)_7%,var(--bg-secondary))] px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-600)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-brand-500)]" />
                      {eyebrow}
                    </span>
                  )}
                  <h1 className="text-2xl font-black tracking-tight text-[var(--text-primary)] sm:text-[1.75rem]">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">
                      {subtitle}
                    </p>
                  )}
                </div>
                {children}
              </div>
              {footer && (
                <div className="mt-5 text-center text-sm leading-7 text-[var(--text-secondary)]">
                  {footer}
                </div>
              )}
            </div>
          </div>

          <aside className="relative hidden overflow-hidden rounded-[2rem] bg-[var(--color-brand-700)] p-8 text-white shadow-[0_30px_90px_-40px_var(--color-brand-800)] lg:flex lg:flex-col lg:justify-between xl:p-10">
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_14%,rgba(255,255,255,0.17),transparent_25%),radial-gradient(circle_at_12%_88%,color-mix(in_oklch,var(--accent)_30%,transparent),transparent_30%)]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full border border-white/10"
              aria-hidden="true"
            />

            <div className="relative">
              <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white/80">
                زیرساخت مالی یکپارچه
              </span>
              <h2 className="mt-6 max-w-md text-3xl font-black leading-[1.45] tracking-tight">
                مسیر روشن‌تری برای کارهای مالی روزانه
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-8 text-white/70">
                حسابداری، فروش، خرید، انبار و خزانه‌داری را در یک محیط هماهنگ مدیریت کنید.
              </p>
            </div>

            <div className="relative mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {AUTH_BENEFITS.map(({ title: benefitTitle, description, icon: Icon }) => (
                <div
                  key={benefitTitle}
                  className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/12 text-white">
                    <Icon size={18} />
                  </span>
                  <p className="mt-3 text-sm font-bold">{benefitTitle}</p>
                  <p className="mt-1.5 text-xs leading-6 text-white/70">{description}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </main>

      <footer className="relative px-6 py-5 text-center text-xs text-[var(--text-tertiary)]">
        <Link href="/" className="hover:text-[var(--text-secondary)] transition-colors">
          {SHELL_COPY.home}
        </Link>
        <span className="mx-2">·</span>
        <span>{SHELL_COPY.copyright}</span>
      </footer>
    </div>
  );
}
