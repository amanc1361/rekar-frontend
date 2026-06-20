import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCategoriesAction } from '@/features/fixedassets/actions';
import { listEmployeesAction } from '@/features/payroll/actions';
import { Alert } from '@/components/ui';
import { CreateAssetForm } from './CreateAssetForm';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'دارایی جدید' };

export default async function NewAssetPage({ params }: Props) {
  const { tenantId } = await params;

  const [catsR, empsR] = await Promise.all([
    listCategoriesAction(tenantId, { only_active: true }),
    listEmployeesAction(tenantId, { status: 'active', per_page: 500 }),
  ]);

  if (catsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{catsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  if (catsR.data.length === 0) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold mt-1 mb-6">دارایی جدید</h1>
        <Alert variant="warning">
          هیچ گروه دارایی فعالی تعریف نشده است. ابتدا از صفحه «گروه‌های دارایی» گروه‌ها را ایجاد کنید.
        </Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">دارایی جدید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        ثبت اطلاعات اولیه دارایی — استهلاک از تاریخ بهره‌برداری شروع می‌شود
      </p>
      <CreateAssetForm
        tenantId={tenantId}
        categories={catsR.data}
        employees={empsR.status === 'success' ? empsR.data.data : []}
      />
    </TenantModulePageContainer>
  );
}
