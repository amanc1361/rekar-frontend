import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listDepartmentsAction, listPositionsAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { CreateEmployeeForm } from './CreateEmployeeForm';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'پرسنل جدید' };

export default async function NewEmployeePage({ params }: Props) {
  const { tenantId } = await params;
  const [deptR, posR] = await Promise.all([
    listDepartmentsAction(tenantId),
    listPositionsAction(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">پرسنل جدید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        اطلاعات شخصی، شغلی و بانکی کارمند را وارد کنید
      </p>
      {(deptR.status === 'error' || posR.status === 'error') && (
        <Alert variant="warning" className="mb-4">
          خطا در بارگذاری دپارتمان‌ها/سمت‌ها — می‌توانید بعداً پرسنل را ویرایش کنید.
        </Alert>
      )}
      <CreateEmployeeForm
        tenantId={tenantId}
        departments={deptR.status === 'success' ? deptR.data : []}
        positions={posR.status === 'success' ? posR.data : []}
      />
    </TenantModulePageContainer>
  );
}
