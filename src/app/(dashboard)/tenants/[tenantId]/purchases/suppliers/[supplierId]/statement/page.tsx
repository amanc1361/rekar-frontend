import { notFound } from 'next/navigation';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { supplierStatementAction } from '@/features/purchases/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { StatementClient } from './StatementClient';

type Props = {
  params: Promise<{ tenantId: string; supplierId: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
};

export const metadata = { title: 'صورت‌حساب تامین‌کننده' };

export default async function SupplierStatementPage({ params, searchParams }: Props) {
  const { tenantId, supplierId } = await params;
  const sp = await searchParams;

  const [result, tenantR] = await Promise.all([
    supplierStatementAction(tenantId, supplierId, { from: sp.from, to: sp.to }),
    getTenantAction(tenantId),
  ]);
  if (result.status === 'error') {
    if (result.message?.includes('not found')) notFound();
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/suppliers/${supplierId}`}>
        ← {result.data.supplier_name}
      </PageBackLink>
      <StatementClient tenantId={tenantId} supplierId={supplierId} statement={result.data} tenant={tenant} />
    </TenantModulePageContainer>
  );
}
