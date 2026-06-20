import { notFound } from 'next/navigation';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import {
  getPurchasePaymentAction, getSupplierAction, getPurchaseDocAction,
} from '@/features/purchases/actions';
import { Alert } from '@/components/ui';
import { PurchasePaymentDetail } from './PurchasePaymentDetail';

type Props = {
  params: Promise<{ tenantId: string; paymentId: string }>;
};

export const metadata = { title: 'جزئیات دریافت' };

export default async function PurchasePaymentDetailPage({ params }: Props) {
  const { tenantId, paymentId } = await params;

  const paymentResult = await getPurchasePaymentAction(tenantId, paymentId);
  if (paymentResult.status === 'error') {
    if (paymentResult.message?.includes('not found')) notFound();
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{paymentResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const p = paymentResult.data;

  const [customerResult, docResult] = await Promise.all([
    getSupplierAction(tenantId, p.supplier_id),
    p.purchase_document_id
      ? getPurchaseDocAction(tenantId, p.purchase_document_id)
      : Promise.resolve({ status: 'success' as const, data: null }),
  ]);

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/payments`}>
        ← پرداخت‌ها
      </PageBackLink>
      <PurchasePaymentDetail
        tenantId={tenantId}
        payment={p}
        customer={customerResult.status === 'success' ? customerResult.data : null}
        salesDoc={docResult.status === 'success' ? docResult.data : null}
      />
    </TenantModulePageContainer>
  );
}
