'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui';
import { useClaimLocalShortcuts } from '@/components/keyboard/localShortcuts';

type Props = {
  href: string;
};

export function NewJournalButton({ href }: Props) {
  const router = useRouter();
  useClaimLocalShortcuts(['F2']);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault();
        router.push(href);
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [href, router]);

  return (
    <div className="group relative inline-flex">
      <Button
        type="button"
        variant="primary"
        iconStart={<Plus size={14} />}
        onClick={() => router.push(href)}
        aria-keyshortcuts="F2"
      >
        سند جدید
      </Button>
      <span className="pointer-events-none absolute end-0 top-full mt-1.5 whitespace-nowrap rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        میانبر: <kbd className="font-mono text-[10px]">F2</kbd>
      </span>
    </div>
  );
}
