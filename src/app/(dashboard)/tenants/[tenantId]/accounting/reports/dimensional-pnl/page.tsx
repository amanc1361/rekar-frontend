import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listFiscalYearsAction } from '@/features/accounting/actions';
import { listTafsiliTypesAction } from '@/features/accounting/actions/tafsili';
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
    listTafsiliTypesAction(tenantId),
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

  // سود و زیان تفکیکی برای مراکز هزینه (۳۱، ۳۲، ۳۳) و پروژه (۵۱)
  const dimTypes = dtR.data.filter((d) => [31, 32, 33, 51].includes(d.id));

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <DimensionalPnLClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        tafsiliTypes={dimTypes}
      />
    </TenantModulePageContainer>
  );
}
