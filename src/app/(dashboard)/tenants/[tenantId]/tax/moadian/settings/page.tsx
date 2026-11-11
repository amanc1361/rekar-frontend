import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { catalogStatusAction, getMoadianSettingsAction, getMoadianSettingsAuditAction } from '@/features/tax/moadian/actions';
import { MoadianCatalogManager } from '@/features/tax/moadian/MoadianCatalogManager';
import { MoadianSettingsForm } from '@/features/tax/moadian/MoadianSettingsForm';

export const metadata = { title: 'تنظیمات سامانه مودیان' };

export default async function MoadianSettingsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [r, audit, catalog] = await Promise.all([getMoadianSettingsAction(tenantId), getMoadianSettingsAuditAction(tenantId), catalogStatusAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">تنظیمات سامانه مودیان</h1>
    {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <MoadianSettingsForm tenantId={tenantId} initial={r.data} audit={audit.status === 'success' ? audit.data : []} />}
    <div className="mt-4">{catalog.status === 'error' ? <Alert variant="danger">{catalog.message}</Alert> : <MoadianCatalogManager tenantId={tenantId} initial={catalog.data} />}</div>
    </TenantModulePageContainer>
  );
}
