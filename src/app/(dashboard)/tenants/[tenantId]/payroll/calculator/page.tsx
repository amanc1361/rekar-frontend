import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listEmployeesAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { CalculatorClient } from './CalculatorClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ employee_id?: string }>;
};

export const metadata = { title: 'محاسبه‌گر فیش حقوقی' };

export default async function CalculatorPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const preset = sp.employee_id;

  const empR = await listEmployeesAction(tenantId, { status: 'active', per_page: 500 });

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">محاسبه‌گر فیش حقوقی</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        پیش‌نمایش محاسبه فیش بدون ذخیره — برای بررسی سناریوها و درآمد خالص پرسنل
      </p>
      {empR.status === 'error' && (
        <Alert variant="danger" className="mb-4">{empR.message}</Alert>
      )}
      <CalculatorClient
        tenantId={tenantId}
        employees={empR.status === 'success' ? empR.data.data : []}
        presetEmployeeId={preset}
      />
    </TenantModulePageContainer>
  );
}
