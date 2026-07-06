import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { TransactionForm } from '../TransactionForm';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';

type Props = { params: Promise<{ tenantId: string }> };

export default async function NewTransactionPage({ params }: Props) {
  const { tenantId } = await params;
  const fyR = await getActiveFiscalYearAction(tenantId);

  if (fyR.status === 'error' || !fyR.data) {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div><h1 className="text-xl font-semibold">ثبت تراکنش</h1></div>
        <Alert variant="warning">ابتدا یک دوره مالی فعال ایجاد کنید</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/transactions`}>← تراکنش‌ها</PageBackLink>
        <h1 className="text-xl font-semibold">ثبت تراکنش جدید</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">دریافت یا پرداخت نقدی/بانکی</p>
      </div>
      <TransactionForm tenantId={tenantId} fiscalYearId={fyR.data.id} />
    </div>
    </TenantModulePageContainer>
  );
}
