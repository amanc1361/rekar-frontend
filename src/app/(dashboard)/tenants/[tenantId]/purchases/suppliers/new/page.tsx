import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { listAccountsAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { SupplierForm } from '../SupplierForm';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'تامین‌کننده جدید' };

export default async function NewSupplierPage({ params }: Props) {
  const { tenantId } = await params;
  const accountsResult = await listAccountsAction(tenantId);

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/suppliers`}>
        ← تامین‌کنندگان
      </PageBackLink>

      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6 tracking-tight">تامین‌کننده جدید</h1>

      {accountsResult.status === 'error' ? (
        <Alert variant="danger">{accountsResult.message}</Alert>
      ) : (
        <SupplierForm tenantId={tenantId} mode="create" accounts={accountsResult.data} />
      )}
    </TenantModulePageContainer>
  );
}
