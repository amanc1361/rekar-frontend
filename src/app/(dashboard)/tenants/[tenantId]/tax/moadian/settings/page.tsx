import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getMoadianSettingsAction, getMoadianSettingsAuditAction } from '@/features/tax/moadian/actions';
import { MoadianSettingsForm } from '@/features/tax/moadian/MoadianSettingsForm';

export const metadata = { title: 'تنظیمات سامانه مودیان' };

export default async function MoadianSettingsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const [r, audit] = await Promise.all([getMoadianSettingsAction(tenantId), getMoadianSettingsAuditAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">تنظیمات سامانه مودیان</h1>
    {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : <MoadianSettingsForm tenantId={tenantId} initial={r.data} audit={audit.status === 'success' ? audit.data : []} />}
    </TenantModulePageContainer>
  );
}
