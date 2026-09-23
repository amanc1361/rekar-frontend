import { redirect } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { requireUser } from '@/lib/auth/session';
import { listDepartmentsAction, listTicketCategoriesAction } from '@/features/ticketing/actions';
import { TicketForm } from '@/features/ticketing/components/TicketForm';
import { loadMemberOptions, loadTicketPerms } from '@/features/ticketing/server';
import type { TicketScope, TicketType } from '@/features/ticketing/types';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{
    type?: string; scope?: string;
    related_type?: string; related_id?: string; related_label?: string;
  }>;
};

export const metadata = { title: 'تیکت جدید' };

const TYPES: TicketType[] = ['support', 'internal_request', 'complaint', 'violation_report', 'user_message'];

export default async function NewTicketPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const perms = await loadTicketPerms(tenantId);
  if (!perms.create) redirect(`/tenants/${tenantId}/ticketing/tickets`);

  const [user, catsR, deptsR, members] = await Promise.all([
    requireUser(),
    listTicketCategoriesAction(tenantId),
    listDepartmentsAction(tenantId),
    loadMemberOptions(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mt-1 mb-4 text-2xl font-bold text-[var(--text-primary)]">تیکت جدید</h1>
      <TicketForm
        tenantId={tenantId}
        currentUserId={user.id}
        categories={catsR.status === 'success' ? catsR.data : []}
        departments={deptsR.status === 'success' ? deptsR.data : []}
        members={members}
        initial={{
          type: TYPES.includes(sp.type as TicketType) ? (sp.type as TicketType) : undefined,
          scope: sp.scope === 'platform' ? ('platform' as TicketScope) : undefined,
          relatedType: sp.related_type,
          relatedId: sp.related_id,
          relatedLabel: sp.related_label,
        }}
      />
    </TenantModulePageContainer>
  );
}
