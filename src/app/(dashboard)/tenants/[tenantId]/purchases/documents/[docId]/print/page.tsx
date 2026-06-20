import { notFound } from 'next/navigation';
import {
  getPurchaseDocAction, getSupplierAction,
} from '@/features/purchases/actions';
import { listProductsAction } from '@/features/inventory/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { PrintPurchaseInvoice } from './PrintPurchaseInvoice';

type Props = {
  params: Promise<{ tenantId: string; documentId: string }>;
};

export const metadata = { title: 'چاپ فاکتور' };

export default async function PrintDocPage({ params }: Props) {
  const { tenantId, documentId } = await params;

  const docResult = await getPurchaseDocAction(tenantId, documentId);
  if (docResult.status === 'error') {
    if (docResult.message?.includes('not found')) notFound();
    return <Alert variant="danger">{docResult.message}</Alert>;
  }

  const [supplierResult, productsResult, tenantResult] = await Promise.all([
    getSupplierAction(tenantId, docResult.data.supplier_id),
    listProductsAction(tenantId, {}),
    getTenantAction(tenantId),
  ]);

  return (
    <PrintPurchaseInvoice
      document={docResult.data}
      supplier={supplierResult.status === 'success' ? supplierResult.data : null}
      products={productsResult.status === 'success' ? productsResult.data : []}
      tenantName={tenantResult.status === 'success' ? tenantResult.data.tenant.name : ''}
    />
  );
}
