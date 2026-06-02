import { notFound } from 'next/navigation';
import {
  getSalesDocAction, getCustomerAction,
} from '@/features/sales/actions';
import { listProductsAction } from '@/features/inventory/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { PrintInvoice } from './PrintInvoice';

type Props = {
  params: Promise<{ tenantId: string; documentId: string }>;
};

export const metadata = { title: 'چاپ فاکتور' };

export default async function PrintDocPage({ params }: Props) {
  const { tenantId, documentId } = await params;

  const docResult = await getSalesDocAction(tenantId, documentId);
  if (docResult.status === 'error') {
    if (docResult.message?.includes('not found')) notFound();
    return <Alert variant="danger">{docResult.message}</Alert>;
  }

  const [customerResult, productsResult, tenantResult] = await Promise.all([
    getCustomerAction(tenantId, docResult.data.customer_id),
    listProductsAction(tenantId, {}),
    getTenantAction(tenantId),
  ]);

  return (
    <PrintInvoice
      document={docResult.data}
      customer={customerResult.status === 'success' ? customerResult.data : null}
      products={productsResult.status === 'success' ? productsResult.data : []}
      tenantName={tenantResult.status === 'success' ? tenantResult.data.tenant.name : ''}
    />
  );
}
