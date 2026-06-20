import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listEmployeesAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { CreateLoanForm } from './CreateLoanForm';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ employee_id?: string }>;
};

export const metadata = { title: 'وام جدید' };

export default async function NewLoanPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const presetEmployeeId = sp.employee_id;

  const empR = await listEmployeesAction(tenantId, { status: 'active', per_page: 500 });

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">وام جدید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        با ایجاد وام فعال، اقساط ماهانه آن خودکار از فیش حقوقی پرسنل کسر می‌شود.
      </p>
      {empR.status === 'error' && (
        <Alert variant="danger" className="mb-4">{empR.message}</Alert>
      )}
      <CreateLoanForm
        tenantId={tenantId}
        employees={empR.status === 'success' ? empR.data.data : []}
        presetEmployeeId={presetEmployeeId}
      />
    </TenantModulePageContainer>
  );
}
