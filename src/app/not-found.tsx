import Link from 'next/link';
import { ERROR_PAGE_COPY } from '@/constants/app';
import { Button } from '@/components/ui';
import { Logo } from '@/components/layout/Logo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-secondary)] p-4">
      <Logo size="lg" />
      <h1 className="mt-8 text-6xl font-bold text-[var(--text-primary)] tabular-nums">{ERROR_PAGE_COPY.notFoundCode}</h1>
      <p className="mt-2 text-lg text-[var(--text-secondary)]">{ERROR_PAGE_COPY.notFoundMessage}</p>
      <Link href="/" className="mt-6">
        <Button>{ERROR_PAGE_COPY.backHome}</Button>
      </Link>
    </div>
  );
}
