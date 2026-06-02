'use client';

import { useEffect } from 'react';
import { ERROR_PAGE_COPY } from '@/constants/app';
import { Button } from '@/components/ui';
import { Logo } from '@/components/layout/Logo';
import { AlertCircle } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-[var(--bg-primary)]">
      <Logo size="lg" href={null} className="mb-8" />
      <div className="w-12 h-12 rounded-full bg-[var(--danger-bg)] text-[var(--danger)] flex items-center justify-center mb-6">
        <AlertCircle size={24} />
      </div>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">{ERROR_PAGE_COPY.errorTitle}</h1>
      <p className="text-[var(--text-secondary)] mb-8 max-w-md text-center">
        {ERROR_PAGE_COPY.errorDescription}
      </p>
      <Button variant="primary" onClick={reset}>{ERROR_PAGE_COPY.retry}</Button>
    </div>
  );
}
