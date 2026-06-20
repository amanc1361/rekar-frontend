import { notFound } from 'next/navigation';
import {
  getTransferAction, listCashBoxesAction, listBanksAction,
} from '@/features/treasury/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { TransferReceiptView } from './TransferReceiptView';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export const metadata = { title: 'چاپ فیش انتقال' };

export default async function TransferPrintPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [tr, cashR, bankR, tenantR] = await Promise.all([
    getTransferAction(tenantId, id),
    listCashBoxesAction(tenantId),
    listBanksAction(tenantId),
    getTenantAction(tenantId),
  ]);

  if (tr.status === 'error') {
    if (tr.message?.includes('not found')) notFound();
    return <Alert variant="danger">{tr.message}</Alert>;
  }
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;

  return (
    <TransferReceiptView
      transfer={tr.data}
      cashBoxes={cashR.status === 'success' ? cashR.data : []}
      bankAccounts={bankR.status === 'success' ? bankR.data : []}
      tenant={tenant}
    />
  );
}
