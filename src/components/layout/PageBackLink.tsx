'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RouteBreadcrumbs } from './RouteBreadcrumbs';

type PageBackLinkProps = {
  href: string;
  children: ReactNode;
};

export function PageBackLink({ href, children }: PageBackLinkProps) {
  const pathname = usePathname();
  const tenantId = pathname.match(/^\/tenants\/([^/]+)/)?.[1];

  if (tenantId) {
    return <RouteBreadcrumbs tenantId={tenantId} />;
  }

  return (
    <Link
      href={href}
      className="route-breadcrumb-link"
    >
      {children}
    </Link>
  );
}
