import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listBankAccountsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { NewStatementClient } from './NewStatementClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ bank_account?: string }>;
};

export const metadata = { title: 'بارگذاری صورتحساب بانک' };

export default async function NewStatementPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const accountsR = await listBankAccountsAction(tenantId);
  if (accountsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{accountsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const activeAccounts = accountsR.data.filter((a) => a.is_active);
  if (activeAccounts.length === 0) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="warning">
          ابتدا یک حساب بانکی فعال ثبت کنید
        </Alert>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <NewStatementClient
        tenantId={tenantId}
        bankAccounts={activeAccounts}
        defaultBankAccountId={sp.bank_account}
      />
    </TenantModulePageContainer>
  );
}
