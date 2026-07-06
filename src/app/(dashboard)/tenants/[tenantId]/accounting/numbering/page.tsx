import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction, getNumberingGapsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { NumberingClient } from './NumberingClient';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string }>;
};

export const metadata = { title: 'شماره‌گذاری اسناد' };

export default async function NumberingPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  // ابتدا لیست دوره های مالی
  const fyR = await listFiscalYearsAction(tenantId);
  if (fyR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{fyR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  // پیدا کردن سال انتخاب شده — یا از query یا اولین باز
  let selectedFy = await resolveFiscalYearId(tenantId, sp.fy);
  if (!selectedFy) {
    const openFy = fyR.data.find((y) => y.status === 'open');
    selectedFy = openFy?.id || fyR.data[0]?.id;
  }

  // گزارش گپ‌ها برای سال انتخاب شده
  let report = null;
  if (selectedFy) {
    const r = await getNumberingGapsAction(tenantId, selectedFy);
    if (r.status === 'success') report = r.data;
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <NumberingClient
        tenantId={tenantId}
        allYears={fyR.data}
        selectedFyId={selectedFy || ''}
        initialReport={report}
      />
    </TenantModulePageContainer>
  );
}
