import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { StatementImportForm } from './StatementImportForm';

type Params = { tenantId: string };

export default async function NewStatementPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div>
        <PageBackLink href={`/tenants/${tenantId}/treasury/reconciliation`}>← تطبیق بانکی</PageBackLink>
        <h1 className="text-2xl font-bold">وارد کردن صورتحساب بانکی</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          صورتحساب را به صورت دستی وارد کنید — سیستم سپس تلاش می‌کند تراکنش‌های منطبق را پیدا کند.
        </p>
      </div>
      <StatementImportForm tenantId={tenantId} />
    </div>
    </TenantModulePageContainer>
  );
}
