import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction, getDashboardAction, getChequeCalendarAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { DashboardClient } from './DashboardClient';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string }>;
};

export const metadata = { title: 'پیشخوان مدیریتی' };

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

  let selectedFy = await resolveFiscalYearId(tenantId, sp.fy);
  if (!selectedFy) {
    const openFy = fyR.data.find((y) => y.status === 'open');
    selectedFy = openFy?.id || fyR.data[0]?.id;
  }

  if (!selectedFy) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="warning">ابتدا یک دوره مالی تعریف کنید</Alert>
      </TenantModulePageContainer>
    );
  }

  const snapR = await getDashboardAction(tenantId, selectedFy);

  // چک‌های سررسید ۳۰ روز آینده برای ویجت نقدینگی
  const today = new Date();
  const in30 = new Date(today.getTime() + 30 * 24 * 3600 * 1000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const chequesR = await getChequeCalendarAction(tenantId, iso(today), iso(in30));

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <DashboardClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        selectedFyId={selectedFy}
        initialSnapshot={snapR.status === 'success' ? snapR.data : null}
        initialError={snapR.status === 'error' ? snapR.message : null}
        upcomingCheques={chequesR.status === 'success' ? chequesR.data : []}
      />
    </TenantModulePageContainer>
  );
}
