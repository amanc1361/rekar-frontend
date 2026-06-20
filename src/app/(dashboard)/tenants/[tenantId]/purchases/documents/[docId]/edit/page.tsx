import { notFound } from 'next/navigation';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import {
  getPurchaseDocAction, getSupplierAction, getPurchasesSettingsAction,
} from '@/features/purchases/actions';
import { listFiscalYearsAction } from '@/features/accounting/actions';
import { listWarehousesAction, listProductsAction } from '@/features/inventory/actions';
import { PurchaseDocumentForm } from '../../PurchaseDocumentForm';

type Props = {
  params: Promise<{ tenantId: string; docId: string }>;
};

export const metadata = { title: 'ویرایش سند خرید' };

export default async function EditPurchaseDocPage({ params }: Props) {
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

  if (doc.status !== 'draft') {
    return (
      <TenantModulePageContainer>
        <Alert variant="warning">فقط اسناد در حالت پیش‌نویس قابل ویرایش هستند.</Alert>
      </TenantModulePageContainer>
    );
  }

  const [supplierResult, fyResult, whResult, prodResult, settingsResult] = await Promise.all([
    getSupplierAction(tenantId, doc.supplier_id),
    listFiscalYearsAction(tenantId),
    listWarehousesAction(tenantId),
    listProductsAction(tenantId),
    getPurchasesSettingsAction(tenantId),
  ]);

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/documents/${docId}`}>
        ← بازگشت به سند
      </PageBackLink>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-6">ویرایش سند خرید</h1>

      <PurchaseDocumentForm
        tenantId={tenantId}
        mode="edit"
        document={doc}
        fiscalYears={fyResult.status === 'success' ? fyResult.data : []}
        warehouses={whResult.status === 'success' ? whResult.data : []}
        existingSupplier={supplierResult.status === 'success' ? supplierResult.data : null}
        existingProducts={prodResult.status === 'success' ? prodResult.data : []}
        settings={settingsResult.status === 'success' ? settingsResult.data : null}
      />
    </TenantModulePageContainer>
  );
}
