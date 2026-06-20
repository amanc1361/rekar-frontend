import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getBankAccountAction, listBankStatementsAction, listReconciliationsAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { BankAccountDetailClient } from './BankAccountDetailClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'جزئیات حساب بانکی' };

export default async function BankAccountDetailPage({ params }: Props) {
  const { tenantId, id } = await params;

  const accountR = await getBankAccountAction(tenantId, id);
  if (accountR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{accountR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const [stmtR, recR] = await Promise.all([
    listBankStatementsAction(tenantId, id),
    listReconciliationsAction(tenantId, id),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <BankAccountDetailClient
        tenantId={tenantId}
        account={accountR.data}
        statements={stmtR.status === 'success' ? stmtR.data : []}
        reconciliations={recR.status === 'success' ? recR.data : []}
      />
    </TenantModulePageContainer>
  );
}
