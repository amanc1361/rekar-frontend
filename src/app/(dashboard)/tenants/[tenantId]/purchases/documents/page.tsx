import { Permitted } from '@/features/rbac/components/Permitted';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { listPurchaseDocsAction, listSuppliersAction } from '@/features/purchases/actions';
import { listFiscalYearsAction, getActiveFiscalYearAction } from '@/features/accounting/actions';
import { Alert, Button, Pagination } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { DocumentsClient } from './DocumentsClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ type?: string; status?: string; page?: string }>;
};

export const metadata = { title: 'اسناد خرید' };

export default async function PurchasesDocumentsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const currentPage = Math.max(1, Number(sp.page) || 1);

  const [fyResult, activeFYResult, suppliersResult] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
    listSuppliersAction(tenantId, { is_active: true }),
  ]);

  const activeFY = activeFYResult.status === 'success' ? activeFYResult.data : null;
  const fiscalYears = fyResult.status === 'success' ? fyResult.data : [];

  const docsResult = activeFY ? await listPurchaseDocsAction(tenantId, {
    fiscal_year_id: activeFY.id,
    type: sp.type as any,
    status: sp.status as any,
    page: currentPage,
    per_page: 25,
  }) : { status: 'success' as const, data: [] };

  const typeTitle = sp.type === 'order' ? 'سفارش‌های خرید' :
                    sp.type === 'invoice' ? 'فاکتورهای خرید' :
                    sp.type === 'return' ? 'برگشت از خرید' : 'اسناد خرید';

  return (
    <TenantModulePageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/purchases`}>
            ← خرید
          </PageBackLink>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 tracking-tight">{typeTitle}</h1>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="purchase-documents" />
          <Permitted permission="purchases:invoice:create">
            <Link href={`/tenants/${tenantId}/purchases/documents/new${sp.type ? `?type=${sp.type}` : ''}`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>سند جدید</Button>
            </Link>
          </Permitted>
        </div>
      </div>

      {!activeFY ? (
        <Alert variant="warning">ابتدا یک دوره مالی فعال داشته باشید.</Alert>
      ) : docsResult.status === 'error' ? (
        <Alert variant="danger">{docsResult.message}</Alert>
      ) : (
        <>
          <DocumentsClient
            tenantId={tenantId}
            initialDocuments={docsResult.data}
            suppliers={suppliersResult.status === 'success' ? suppliersResult.data : []}
            fiscalYears={fiscalYears}
            initialFyId={activeFY.id}
            initialType={sp.type ?? ''}
            initialStatus={sp.status ?? ''}
          />
          {docsResult.meta && (
            <Pagination page={docsResult.meta.page} perPage={docsResult.meta.per_page} total={docsResult.meta.total} />
          )}
        </>
      )}
    </TenantModulePageContainer>
  );
}
