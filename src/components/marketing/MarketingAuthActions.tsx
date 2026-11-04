'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui';

type Props = {
  dashboardLabel: string;
  loginLabel: string;
  startFreeLabel: string;
};

export function MarketingAuthActions({ dashboardLabel, loginLabel, startFreeLabel }: Props) {
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/session', {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((result: { authenticated?: boolean } | null) => {
        if (result?.authenticated) setAuthenticated(true);
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  if (authenticated) {
    return (
      <Link href="/dashboard" className="ms-2">
        <Button variant="primary" size="sm">{dashboardLabel}</Button>
      </Link>
    );
  }

  return (
    <>
      <Link href="/login"><Button variant="ghost" size="sm">{loginLabel}</Button></Link>
      <Link href="/register"><Button variant="primary" size="sm">{startFreeLabel}</Button></Link>
    </>
  );
}
