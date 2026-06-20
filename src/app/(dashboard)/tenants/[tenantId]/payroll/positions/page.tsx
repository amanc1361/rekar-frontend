import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listPositionsAction, listDepartmentsAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { PositionsClient } from './PositionsClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'سمت‌ها' };

export default async function PositionsPage({ params }: Props) {
  const { tenantId } = await params;
  const [posR, deptR] = await Promise.all([
    listPositionsAction(tenantId, true),
    listDepartmentsAction(tenantId),
  ]);

  if (posR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{posR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">سمت‌ها</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        تعریف عناوین شغلی برای تخصیص به پرسنل
      </p>
      <PositionsClient
        tenantId={tenantId}
        initialItems={posR.data}
        departments={deptR.status === 'success' ? deptR.data : []}
      />
    </TenantModulePageContainer>
  );
}
