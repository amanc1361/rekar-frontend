'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SubscriptionManager } from './SubscriptionManager';
import type { ModuleSubscription } from '../types';
import { ModuleGrantPanel } from './ModuleGrantPanel';

export function SubscriptionWorkspace({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState<ModuleSubscription[]>([]);
  const [version, setVersion] = useState(0);
  return <div className="space-y-5">
    <SubscriptionManager tenantId={tenantId} refreshKey={version} onLoaded={setSubscriptions} onChanged={() => router.refresh()} />
    <ModuleGrantPanel activeModules={subscriptions.filter((m) => m.is_active && !m.cancelled_at).map((m) => m.module_code)} tenantId={tenantId} onGranted={() => { setVersion((v) => v + 1); router.refresh(); }} />
  </div>;
}
