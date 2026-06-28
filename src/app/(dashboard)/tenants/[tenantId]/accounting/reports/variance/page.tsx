import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction, getVarianceReportAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { VarianceClient } from './VarianceClient';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string; type?: 'revenue' | 'expense' }>;
};

export const metadata = { title: 'گزارش انحراف بودجه' };

export default async function VariancePage({ params, searchParams }: Props) {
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

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <VarianceClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        defaultFyId={selectedFy || ''}
        defaultType={sp.type}
      />
    </TenantModulePageContainer>
  );
}
