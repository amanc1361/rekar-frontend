import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  listFiscalYearsAction, listBudgetsAction, listAccountsAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { BudgetsClient } from './BudgetsClient';
import { resolveFiscalYearId } from '@/features/accounting/server/resolveFiscalYear';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ fy?: string }>;
};

export const metadata = { title: 'بودجه‌ها' };

export default async function BudgetsPage({ params, searchParams }: Props) {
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

  const [budgetsR, accountsR] = await Promise.all([
    selectedFy
      ? listBudgetsAction(tenantId, selectedFy)
      : Promise.resolve({ status: 'success' as const, data: [] }),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <BudgetsClient
        tenantId={tenantId}
        fiscalYears={fyR.data}
        selectedFyId={selectedFy || ''}
        initialBudgets={budgetsR.status === 'success' ? budgetsR.data : []}
        accounts={accountsR.status === 'success'
          ? accountsR.data.filter((a) => a.account_type === 'revenue' || a.account_type === 'expense')
          : []}
      />
    </TenantModulePageContainer>
  );
}
