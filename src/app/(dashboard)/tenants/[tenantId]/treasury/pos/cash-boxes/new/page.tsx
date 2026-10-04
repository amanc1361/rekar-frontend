import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { CashBoxForm } from '../CashBoxForm';

type Props = { params: Promise<{ tenantId: string }> };

export default async function NewCashBoxPage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/pos/cash-boxes`}>← صندوق‌ها</PageBackLink>
        <h1 className="text-xl font-semibold">افزودن صندوق</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">ایجاد صندوق جدید برای موجودی نقدی</p>
      </div>
      <CashBoxForm tenantId={tenantId} />
    </div>
    </TenantModulePageContainer>
  );
}
