import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { F2ShortcutLinkButton } from '@/components/keyboard/F2ShortcutLinkButton';
import { Alert } from '@/components/ui';
import { listDepartmentsAction, listTicketCategoriesAction, listTicketsAction } from '@/features/ticketing/actions';
import { TicketsListClient } from '@/features/ticketing/components/TicketsListClient';
import { viewToQuery } from '@/features/ticketing/helpers';
import { loadTicketPerms } from '@/features/ticketing/server';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{
    view?: string; search?: string; priority?: string;
    category_id?: string; department_id?: string; page?: string;
  }>;
};

export const metadata = { title: 'تیکت‌ها' };

export default async function TicketsListPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const [ticketsR, catsR, deptsR, perms] = await Promise.all([
    listTicketsAction(tenantId, {
      ...viewToQuery(sp.view),
      search: sp.search || undefined,
      priority: sp.priority || undefined,
      category_id: sp.category_id || undefined,
      department_id: sp.department_id || undefined,
      page,
      per_page: 25,
    }),
    listTicketCategoriesAction(tenantId),
    listDepartmentsAction(tenantId),
    loadTicketPerms(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mt-1 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">تیکت‌ها</h1>
        {perms.create && (
          <F2ShortcutLinkButton href={`/tenants/${tenantId}/ticketing/tickets/new`}>تیکت جدید</F2ShortcutLinkButton>
        )}
      </div>

      {ticketsR.status === 'error' ? (
        <Alert variant="danger">{ticketsR.message}</Alert>
      ) : (
        <TicketsListClient
          tickets={ticketsR.data.data}
          meta={ticketsR.data.meta}
          detailBase={`/tenants/${tenantId}/ticketing/tickets`}
          categories={catsR.status === 'success' ? catsR.data : []}
          departments={deptsR.status === 'success' ? deptsR.data : []}
        />
      )}
    </TenantModulePageContainer>
  );
}
