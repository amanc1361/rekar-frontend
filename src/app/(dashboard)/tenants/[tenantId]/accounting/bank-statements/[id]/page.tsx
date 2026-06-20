import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import {
  getBankStatementAction, listBankTransactionsAction,
  getBankAccountAction,
} from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { ReconcileWorkspaceClient } from './ReconcileWorkspaceClient';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'تطبیق صورتحساب' };

export default async function ReconcileWorkspacePage({ params }: Props) {
  const { tenantId, id } = await params;

  const stmtR = await getBankStatementAction(tenantId, id);
  if (stmtR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{stmtR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const [accR, txR] = await Promise.all([
    getBankAccountAction(tenantId, stmtR.data.bank_account_id),
    listBankTransactionsAction(tenantId, id),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <ReconcileWorkspaceClient
        tenantId={tenantId}
        statement={stmtR.data}
        bankAccount={accR.status === 'success' ? accR.data : null}
        initialTransactions={txR.status === 'success' ? txR.data : []}
      />
    </TenantModulePageContainer>
  );
}
