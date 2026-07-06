import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { TransferForm } from '../TransferForm';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';

type Props = { params: Promise<{ tenantId: string }> };

export default async function NewTransferPage({ params }: Props) {
  const { tenantId } = await params;
  const fyR = await getActiveFiscalYearAction(tenantId);

  if (fyR.status === 'error' || !fyR.data) {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div><h1 className="text-xl font-semibold">انتقال داخلی</h1></div>
        <Alert variant="warning">ابتدا یک دوره مالی فعال ایجاد کنید</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/transfers`}>← انتقال داخلی</PageBackLink>
        <h1 className="text-xl font-semibold">انتقال جدید</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">انتقال وجه بین صندوق/بانک</p>
      </div>
      <TransferForm tenantId={tenantId} fiscalYearId={fyR.data.id} />
    </div>
    </TenantModulePageContainer>
  );
}
