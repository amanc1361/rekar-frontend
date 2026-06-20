'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isVisitorLoggedIn, getVisitorAgent, type VisitorAgentInfo } from '../lib/session';

type Props = {
  children: (agent: VisitorAgentInfo) => React.ReactNode;
};

export function VisitorAuthGuard({ children }: Props) {
  const router = useRouter();
  const [agent, setAgent] = useState<VisitorAgentInfo | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isVisitorLoggedIn()) {
      router.replace('/v/login');
      return;
    }
    setAgent(getVisitorAgent());
    setChecked(true);
  }, [router]);

  if (!checked || !agent) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="text-sm text-[var(--text-tertiary)]">در حال بارگذاری...</div>
      </div>
    );
  }

  return <>{children(agent)}</>;
}
