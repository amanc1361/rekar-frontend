import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { ChequeForm } from '../ChequeForm';

type Props = { params: Promise<{ tenantId: string }> };

export default async function NewChequePage({ params }: Props) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/cheques`}>← چک‌ها</PageBackLink>
        <h1 className="text-xl font-semibold">ثبت چک جدید</h1>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">چک دریافتی یا صادره</p>
      </div>
      <ChequeForm tenantId={tenantId} />
    </div>
    </TenantModulePageContainer>
  );
}
