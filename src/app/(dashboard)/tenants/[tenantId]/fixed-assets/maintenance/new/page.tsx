import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listAssetsAction } from '@/features/fixedassets/actions';
import { listEmployeesAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { CreateMaintenanceForm } from './CreateMaintenanceForm';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تعمیر جدید' };

export default async function NewMaintenancePage({ params }: Props) {
  const { tenantId } = await params;
  const [assetsR, empsR] = await Promise.all([
    listAssetsAction(tenantId, { per_page: 500 }),
    listEmployeesAction(tenantId, { status: 'active', per_page: 500 }),
  ]);

  if (assetsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{assetsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const eligibleAssets = (assetsR.data.data ?? []).filter(
    (a) => a.status !== 'disposed' && a.status !== 'written_off',
  );

  if (eligibleAssets.length === 0) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold mt-1 mb-6">تعمیر جدید</h1>
        <Alert variant="warning">دارایی فعالی برای ثبت تعمیر وجود ندارد.</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">تعمیر جدید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        ثبت تعمیر/نگه‌داری — با گزینه capitalize برای تعمیرات سرمایه‌ای
      </p>
      <CreateMaintenanceForm
        tenantId={tenantId}
        assets={eligibleAssets}
        employees={empsR.status === 'success' ? empsR.data.data : []}
      />
    </TenantModulePageContainer>
  );
}
