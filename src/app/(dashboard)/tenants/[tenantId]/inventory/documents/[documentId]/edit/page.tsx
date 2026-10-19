import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getTransactionAction } from '@/features/inventory/transactions/actions';
import { TransactionForm } from '@/features/inventory/transactions/TransactionForm';
import { DIRECTION_LABEL } from '@/features/inventory/transactions/types';
import { loadFormData } from '../../formData';

export const metadata = { title: 'ویرایش سند انبار' };

type Props = { params: Promise<{ tenantId: string; documentId: string }> };

export default async function EditDocumentPage({ params }: Props) {
  const { tenantId, documentId } = await params;
  const r = await getTransactionAction(tenantId, documentId);
  if (r.status === 'error') return <TenantModulePageContainer><Alert variant="danger">{r.message}</Alert></TenantModulePageContainer>;
  const tx = r.data;
  const data = await loadFormData(tenantId, tx.direction);
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">ویرایش {DIRECTION_LABEL[tx.direction]} {tx.transaction_number}</h1>
      </div>
      {tx.status === 'cancelled' ? <Alert variant="warning">سند باطل‌شده قابل ویرایش نیست.</Alert>
        : tx.direction === 'receipt' && tx.paired_transaction_id ? <Alert variant="warning">این رسیدِ انتقال است؛ حواله‌ی انتقال را ویرایش کنید.</Alert>
        : data.error ? <Alert variant="danger">{data.error}</Alert>
        : <TransactionForm tenantId={tenantId} direction={tx.direction} types={data.types} warehouses={data.warehouses} projects={data.projects} costCenters={data.costCenters} fiscalYear={data.fiscalYear} existing={tx} />}
    </TenantModulePageContainer>
  );
}
