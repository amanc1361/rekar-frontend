import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  listFiscalYearsAction, listFxRevaluationsAction,
  getForeignBalancesAction, getFxSettingsAction, listAccountsAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { FxClient } from './FxClient';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string }>;
};

export const metadata = { title: 'تجدید ارزیابی ارز' };

export default async function FxPage({ params, searchParams }: Props) {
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

  const [revsR, balancesR, settingsR, accountsR] = await Promise.all([
    selectedFy ? listFxRevaluationsAction(tenantId, selectedFy) : Promise.resolve({ status: 'success' as const, data: [] }),
    selectedFy ? getForeignBalancesAction(tenantId, selectedFy) : Promise.resolve({ status: 'success' as const, data: [] }),
    getFxSettingsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <FxClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        selectedFyId={selectedFy || ''}
        revaluations={revsR.status === 'success' ? revsR.data : []}
        balances={balancesR.status === 'success' ? balancesR.data : []}
        settings={settingsR.status === 'success' ? settingsR.data : { base_currency: 'IRR', rate_source: 'manual' }}
        accounts={accountsR.status === 'success' ? accountsR.data : []}
      />
    </TenantModulePageContainer>
  );
}
