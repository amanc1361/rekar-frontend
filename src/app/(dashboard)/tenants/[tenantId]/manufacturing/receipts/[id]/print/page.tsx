import { notFound } from 'next/navigation';
import { getReceiptAction } from '@/features/manufacturing/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { ProductionReceiptPrintView } from './ProductionReceiptPrintView';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export const metadata = { title: 'چاپ رسید تولید' };

export default async function ReceiptPrintPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [r, tenantR] = await Promise.all([
    getReceiptAction(tenantId, id),
    getTenantAction(tenantId),
  ]);

  if (r.status === 'error') {
    if (r.message?.includes('not found')) notFound();
    return <Alert variant="danger">{r.message}</Alert>;
  }
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;

  return <ProductionReceiptPrintView receipt={r.data} tenant={tenant} />;
}
