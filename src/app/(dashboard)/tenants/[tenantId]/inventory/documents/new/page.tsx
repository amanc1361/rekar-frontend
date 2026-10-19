import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { TransactionForm } from '@/features/inventory/transactions/TransactionForm';
import { DIRECTION_LABEL, type Direction } from '@/features/inventory/transactions/types';
import { loadFormData } from '../formData';

export const metadata = { title: 'سند انبار جدید' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<{ direction?: string }> };

export default async function NewDocumentPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const direction: Direction = (await searchParams).direction === 'issue' ? 'issue' : 'receipt';
  const data = await loadFormData(tenantId, direction);
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{DIRECTION_LABEL[direction]} جدید</h1>
      </div>
      {data.error ? <Alert variant="danger">{data.error}</Alert> : (
        <TransactionForm tenantId={tenantId} direction={direction} types={data.types} warehouses={data.warehouses} projects={data.projects} costCenters={data.costCenters} fiscalYear={data.fiscalYear} />
      )}
    </TenantModulePageContainer>
  );
}
