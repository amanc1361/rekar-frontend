'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';

type PageBackLinkProps = {
  href: string;
  children: ReactNode;
};

export function PageBackLink({ href, children }: PageBackLinkProps) {
  return (
    <Link
      href={href}
      className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
    >
      {children}
    </Link>
  );
}
