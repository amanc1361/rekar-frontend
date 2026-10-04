import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { BankAccountForm } from '../../BankAccountForm';
import { getBankAction } from '@/features/treasury/actions';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export default async function EditBankPage({ params }: Props) {
  const { tenantId, id } = await params;
  const r = await getBankAction(tenantId, id);
  if (r.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div><h1 className="text-xl font-semibold">ویرایش حساب بانکی</h1></div>
        <Alert variant="danger">{r.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }
  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/pos/bank-accounts/${id}`}>← بازگشت به حساب</PageBackLink>
        <h1 className="text-xl font-semibold">ویرایش حساب — {r.data.bank_name}</h1>
      </div>
      <BankAccountForm tenantId={tenantId} initial={r.data} />
    </div>
    </TenantModulePageContainer>
  );
}
