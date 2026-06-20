import { notFound } from 'next/navigation';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import {
  getPurchaseDocAction, getSupplierAction,
} from '@/features/purchases/actions';
import { listFiscalYearsAction } from '@/features/accounting/actions';
import { listWarehousesAction, listProductsAction } from '@/features/inventory/actions';
import { PurchaseDocumentDetail } from './PurchaseDocumentDetail';

type Props = {
  params: Promise<{ tenantId: string; docId: string }>;
};

export const metadata = { title: 'سند خرید' };

export default async function PurchaseDocPage({ params }: Props) {
  const { tenantId, docId } = await params;

  const docResult = await getPurchaseDocAction(tenantId, docId);
  if (docResult.status === 'error') {
    if (docResult.message?.includes('NOT_FOUND')) notFound();
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{docResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }
  const doc = docResult.data;

  const [supplierResult, fyResult, whResult, prodResult] = await Promise.all([
    getSupplierAction(tenantId, doc.supplier_id),
    listFiscalYearsAction(tenantId),
    listWarehousesAction(tenantId),
    listProductsAction(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/documents`}>
        ← اسناد خرید
      </PageBackLink>
      <PurchaseDocumentDetail
        tenantId={tenantId}
        document={doc}
        supplier={supplierResult.status === 'success' ? supplierResult.data : null}
        fiscalYears={fyResult.status === 'success' ? fyResult.data : []}
        warehouses={whResult.status === 'success' ? whResult.data : []}
        products={prodResult.status === 'success' ? prodResult.data : []}
      />
    </TenantModulePageContainer>
  );
}
