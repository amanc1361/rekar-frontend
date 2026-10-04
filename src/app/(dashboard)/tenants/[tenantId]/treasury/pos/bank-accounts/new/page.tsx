import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { BankAccountForm } from '../BankAccountForm';

type Props = { params: Promise<{ tenantId: string }> };

export default async function NewBankPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/pos/bank-accounts`}>← حساب‌های بانکی</PageBackLink>
        <h1 className="text-xl font-semibold">افزودن حساب بانکی</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">ثبت حساب جدید برای شرکت</p>
      </div>
      <BankAccountForm tenantId={tenantId} />
    </div>
    </TenantModulePageContainer>
  );
}
