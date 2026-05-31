import { notFound } from 'next/navigation';
import { getChequeAction, getBankAction } from '@/features/treasury/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { ChequeReceiptView } from './ChequeReceiptView';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'چاپ چک' };

export default async function ChequePrintPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [chR, tenantR] = await Promise.all([
    getChequeAction(tenantId, id),
    getTenantAction(tenantId),
  ]);

  if (chR.status === 'error') {
    if (chR.message?.includes('not found')) notFound();
    return <Alert variant="danger">{chR.message}</Alert>;
  }

  let bankAccount = null;
  if (chR.data.bank_account_id) {
    const b = await getBankAction(tenantId, chR.data.bank_account_id);
    if (b.status === 'success') bankAccount = b.data;
  }
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;

  return (
    <ChequeReceiptView
      cheque={chR.data}
      bankAccount={bankAccount}
      tenant={tenant}
    />
  );
}
