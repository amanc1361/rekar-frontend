import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listDepartmentsAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { DepartmentsClient } from './DepartmentsClient';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'دپارتمان‌ها' };

export default async function DepartmentsPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listDepartmentsAction(tenantId, true);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">دپارتمان‌ها</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        تعریف بخش‌های سازمانی برای تخصیص پرسنل
      </p>
      <DepartmentsClient tenantId={tenantId} initialItems={result.data} />
    </TenantModulePageContainer>
  );
}
