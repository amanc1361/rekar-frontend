import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listBankAccountsAction, listAccountsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { BankAccountsClient } from './BankAccountsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'حساب‌های بانکی' };

export default async function BankAccountsPage({ params }: Props) {
  const { tenantId } = await params;

  const [accountsR, ledgerR] = await Promise.all([
    listBankAccountsAction(tenantId),
    listAccountsAction(tenantId, { postable: true, active: true }),
  ]);

  if (accountsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{accountsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  // فقط حساب‌های دارایی برای انتخاب
  const ledgerAccounts = ledgerR.status === 'success'
    ? ledgerR.data.filter((a) => a.account_type === 'asset')
    : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <BankAccountsClient
        tenantId={tenantId}
        initialAccounts={accountsR.data}
        ledgerAccounts={ledgerAccounts}
      />
    </TenantModulePageContainer>
  );
}
