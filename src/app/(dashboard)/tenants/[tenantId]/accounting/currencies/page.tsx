import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listCurrenciesAction, listExchangeRatesAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { CurrenciesClient } from './CurrenciesClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'ارزها و نرخ تبدیل' };

export default async function CurrenciesPage({ params }: Props) {
  const { tenantId } = await params;
  const [cR, rR] = await Promise.all([
    listCurrenciesAction(tenantId),
    listExchangeRatesAction(tenantId),
  ]);

  if (cR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{cR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <CurrenciesClient
        tenantId={tenantId}
        currencies={cR.data}
        initialRates={rR.status === 'success' ? rR.data : []}
      />
    </TenantModulePageContainer>
  );
}
