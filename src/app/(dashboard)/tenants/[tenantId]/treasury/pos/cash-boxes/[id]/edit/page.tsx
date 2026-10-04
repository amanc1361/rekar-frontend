import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { CashBoxForm } from '../../CashBoxForm';
import { getCashBoxAction } from '@/features/treasury/actions';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export default async function EditCashBoxPage({ params }: Props) {
  const { tenantId, id } = await params;
  const r = await getCashBoxAction(tenantId, id);
  if (r.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div><h1 className="text-xl font-semibold">ویرایش صندوق</h1></div>
        <Alert variant="danger">{r.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }
  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/pos/cash-boxes/${id}`}>← بازگشت به صندوق</PageBackLink>
        <h1 className="text-xl font-semibold">ویرایش صندوق — {r.data.name}</h1>
      </div>
      <CashBoxForm tenantId={tenantId} initial={r.data} />
    </div>
    </TenantModulePageContainer>
  );
}
