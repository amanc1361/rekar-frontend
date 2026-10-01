import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { listTransactionsAction } from '@/features/inventory/transactions/actions';
import { TransactionsList } from '@/features/inventory/transactions/TransactionsList';
import type { Direction, TxStatus } from '@/features/inventory/transactions/types';

export const metadata = { title: 'اسناد انبار' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string | undefined>> };

const PER_PAGE = 50;

export default async function DocumentsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const r = await listTransactionsAction(tenantId, { direction: (sp.direction || undefined) as Direction | undefined,
    status: (sp.status || undefined) as TxStatus | undefined, page, per_page: PER_PAGE });
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">اسناد انبار</h1>
      </div>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : (
        <TransactionsList tenantId={tenantId} items={r.data.items} total={r.data.total} page={page} perPage={PER_PAGE} />
      )}
    </TenantModulePageContainer>
  );
}
