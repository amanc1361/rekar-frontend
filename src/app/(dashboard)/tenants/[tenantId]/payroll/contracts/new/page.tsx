import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  listEmployeesAction, listPositionsAction, getSettingsAction,
} from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { CreateContractForm } from './CreateContractForm';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ employee_id?: string }>;
};

export const metadata = { title: 'حکم استخدام جدید' };

export default async function NewContractPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const presetEmployeeId = sp.employee_id;

  const [empR, posR, settingsR] = await Promise.all([
    listEmployeesAction(tenantId, { status: 'active', per_page: 500 }),
    listPositionsAction(tenantId),
    getSettingsAction(tenantId, 1404),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">حکم استخدام جدید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        صدور حکم با حقوق پایه و مزایا — برای هر پرسنل تنها یک حکم فعال در هر زمان قابل ثبت است
      </p>
      {empR.status === 'error' && (
        <Alert variant="danger" className="mb-4">{empR.message}</Alert>
      )}
      <CreateContractForm
        tenantId={tenantId}
        employees={empR.status === 'success' ? empR.data.data : []}
        positions={posR.status === 'success' ? posR.data : []}
        presetEmployeeId={presetEmployeeId}
        defaultHousing={settingsR.status === 'success' ? settingsR.data.minimum_housing : '0'}
        defaultFood={settingsR.status === 'success' ? settingsR.data.minimum_food : '0'}
        defaultChild={settingsR.status === 'success' ? settingsR.data.child_allowance_default : '0'}
        defaultMinWage={settingsR.status === 'success' ? settingsR.data.minimum_wage_monthly : '0'}
      />
    </TenantModulePageContainer>
  );
}
