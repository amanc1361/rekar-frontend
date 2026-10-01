import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { getTransactionAction } from '@/features/inventory/transactions/actions';
import { TransactionDetail } from '@/features/inventory/transactions/TransactionDetail';

export const metadata = { title: 'سند انبار' };

type Props = { params: Promise<{ tenantId: string; documentId: string }>; searchParams: Promise<{ finalize_error?: string }> };

export default async function DocumentPage({ params, searchParams }: Props) {
  const { tenantId, documentId } = await params;
  const { finalize_error } = await searchParams;
  const r = await getTransactionAction(tenantId, documentId);
  return (
    <TenantModulePageContainer>
      <div className="mb-6"><RouteBreadcrumbs tenantId={tenantId} /></div>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert>
        : <TransactionDetail key={r.data.status} tenantId={tenantId} tx={r.data} initialError={finalize_error ?? null} />}
    </TenantModulePageContainer>
  );
}
