import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction, getDashboardAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { DashboardClient } from './DashboardClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string }>;
};

export const metadata = { title: 'داشبورد مدیریتی' };

export default async function DashboardPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const fyR = await listFiscalYearsAction(tenantId);
  if (fyR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{fyR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  let selectedFy = sp.fy;
  if (!selectedFy) {
    const openFy = fyR.data.find((y) => y.status === 'open');
    selectedFy = openFy?.id || fyR.data[0]?.id;
  }

  if (!selectedFy) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="warning">ابتدا یک سال مالی تعریف کنید</Alert>
      </TenantModulePageContainer>
    );
  }

  const snapR = await getDashboardAction(tenantId, selectedFy);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <DashboardClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        selectedFyId={selectedFy}
        initialSnapshot={snapR.status === 'success' ? snapR.data : null}
        initialError={snapR.status === 'error' ? snapR.message : null}
      />
    </TenantModulePageContainer>
  );
}
