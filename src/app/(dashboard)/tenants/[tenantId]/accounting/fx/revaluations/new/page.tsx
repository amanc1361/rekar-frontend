import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  listFiscalYearsAction, getForeignBalancesAction,
  listCurrenciesAction, getFxSettingsAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { NewRevaluationClient } from './NewRevaluationClient';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string }>;
};

export const metadata = { title: 'تجدید ارزیابی جدید' };

export default async function NewRevaluationPage({ params, searchParams }: Props) {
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
        <Alert variant="warning">دوره مالی فعالی یافت نشد</Alert>
      </TenantModulePageContainer>
    );
  }

  const [balancesR, settingsR, currenciesR] = await Promise.all([
    getForeignBalancesAction(tenantId, selectedFy),
    getFxSettingsAction(tenantId),
    listCurrenciesAction(tenantId, 'tenant'),
  ]);

  if (settingsR.status === 'error' || !settingsR.data.fx_gain_account_id || !settingsR.data.fx_loss_account_id) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">
          ابتدا حساب‌های سود/زیان تسعیر ارز را در تنظیمات FX انتخاب کنید
        </Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <NewRevaluationClient
        tenantId={tenantId}
        fiscalYearId={selectedFy}
        fiscalYearName={fyR.data.find((y) => y.id === selectedFy)?.name || ''}
        balances={balancesR.status === 'success' ? balancesR.data : []}
        currencies={currenciesR.status === 'success' ? currenciesR.data : []}
      />
    </TenantModulePageContainer>
  );
}
