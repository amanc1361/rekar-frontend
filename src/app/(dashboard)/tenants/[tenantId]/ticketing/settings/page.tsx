import { redirect } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listDepartmentsAction, listSLAAction, listTicketCategoriesAction } from '@/features/ticketing/actions';
import { loadMemberOptions, loadTicketPerms } from '@/features/ticketing/server';
import { TicketSettingsClient } from './TicketSettingsClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تنظیمات پشتیبانی' };

export default async function TicketSettingsPage({ params }: Props) {
  const { tenantId } = await params;

  const perms = await loadTicketPerms(tenantId);
  if (!perms.settingsRead) redirect(`/tenants/${tenantId}/ticketing`);

  const [deptsR, catsR, slaR, members] = await Promise.all([
    listDepartmentsAction(tenantId, true),
    listTicketCategoriesAction(tenantId, true),
    listSLAAction(tenantId),
    loadMemberOptions(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mt-1 mb-4 text-2xl font-bold text-[var(--text-primary)]">تنظیمات پشتیبانی</h1>
      <TicketSettingsClient
        tenantId={tenantId}
        canEdit={perms.settingsUpdate}
        departments={deptsR.status === 'success' ? deptsR.data : []}
        categories={catsR.status === 'success' ? catsR.data : []}
        slaPolicies={slaR.status === 'success' ? slaR.data : []}
        members={members}
        loadError={[deptsR, catsR, slaR].find((r) => r.status === 'error')?.status === 'error'
          ? 'بخشی از تنظیمات بارگذاری نشد' : null}
      />
    </TenantModulePageContainer>
  );
}
