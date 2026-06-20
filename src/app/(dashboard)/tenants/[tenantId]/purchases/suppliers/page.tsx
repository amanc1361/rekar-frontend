import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { listSuppliersAction } from '@/features/purchases/actions';
import { Alert, Button, Pagination } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { SuppliersClient } from './SuppliersClient';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ page?: string }>;
};

export const metadata = { title: 'تامین‌کنندگان' };

export default async function SuppliersPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const currentPage = Math.max(1, Number(sp.page) || 1);
  const result = await listSuppliersAction(tenantId, { page: currentPage, per_page: 25 });

  return (
    <TenantModulePageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/purchases`}>
            ← خرید
          </PageBackLink>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 tracking-tight">تامین‌کنندگان</h1>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="suppliers" />
          <Permitted permission="purchases:supplier:create">
            <Link href={`/tenants/${tenantId}/purchases/suppliers/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>تامین‌کننده جدید</Button>
            </Link>
          </Permitted>
        </div>
      </div>

      {result.status === 'error' ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : (
        <>
          <SuppliersClient tenantId={tenantId} initialList={result.data} />
          {result.meta && (
            <Pagination page={result.meta.page} perPage={result.meta.per_page} total={result.meta.total} />
          )}
        </>
      )}
    </TenantModulePageContainer>
  );
}
