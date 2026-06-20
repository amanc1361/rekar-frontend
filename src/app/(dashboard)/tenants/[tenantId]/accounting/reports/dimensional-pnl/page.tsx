import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction, listDimensionTypesAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { DimensionalPnLClient } from './DimensionalPnLClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'سود و زیان به‌تفکیک' };

export default async function DimensionalPnLPage({ params }: Props) {
  const { tenantId } = await params;
  const [fyR, dtR] = await Promise.all([
    listFiscalYearsAction(tenantId),
    listDimensionTypesAction(tenantId),
  ]);

  if (fyR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{fyR.message}</Alert>
      </TenantModulePageContainer>
    );
  }
  if (dtR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{dtR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  // فقط cost_center و project قابل گزارش‌گیری هستند
  const dimTypes = dtR.data.filter((d) => d.code === 'cost_center' || d.code === 'project');

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <DimensionalPnLClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        dimensionTypes={dimTypes}
      />
    </TenantModulePageContainer>
  );
}
