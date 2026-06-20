import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listNotificationsAction } from '@/features/notification/actions';
import { Alert } from '@/components/ui';
import { NotificationsListClient } from './NotificationsListClient';
import type { NotifCategory } from '@/features/notification/api';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ category?: string; only_unread?: string }>;
};

export const metadata = { title: 'اعلانات' };

export default async function NotificationsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const r = await listNotificationsAction(tenantId, {
    category: sp.category as NotifCategory | undefined,
    only_unread: sp.only_unread === 'true',
    limit: 100,
  });

  if (r.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{r.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <NotificationsListClient
        tenantId={tenantId}
        initialItems={r.data}
        currentCategory={sp.category as NotifCategory | undefined}
        onlyUnread={sp.only_unread === 'true'}
      />
    </TenantModulePageContainer>
  );
}
