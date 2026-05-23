import Link from 'next/link';
import type { ReactNode } from 'react';
import { SHELL_COPY } from '@/constants/app';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

type AuthShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] gradient-soft">
      {/* Subtle decorative dots */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.015]"
        style={{
          backgroundImage:
            'radial-gradient(circle, currentColor 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          color: 'var(--text-primary)',
        }}
      />

      <header className="relative px-6 h-16 flex items-center justify-between">
        <Logo size="md" />
        <ThemeToggle />
      </header>

      <main className="relative flex-1 flex items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md animate-in">
          <div className="bg-[var(--bg-elevated)] border border-[var(--border-primary)] rounded-2xl shadow-lg p-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>
            {children}
          </div>
          {footer && (
            <div className="mt-6 text-center text-sm text-[var(--text-secondary)]">
              {footer}
            </div>
          )}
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
