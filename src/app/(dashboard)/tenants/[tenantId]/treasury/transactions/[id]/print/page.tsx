import { notFound } from 'next/navigation';
import {
  getTransactionAction,
  listCashBoxesAction,
  listBanksAction,
} from '@/features/treasury/actions';
import { getAccountAction } from '@/features/accounting/actions/accounts';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { TreasuryReceiptView } from './TreasuryReceiptView';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'چاپ رسید' };

export default async function TreasuryPrintPage({ params }: Props) {
  const { tenantId, id } = await params;

  const [txR, cashR, bankR, tenantR] = await Promise.all([
    getTransactionAction(tenantId, id),
    listCashBoxesAction(tenantId),
    listBanksAction(tenantId),
    getTenantAction(tenantId),
  ]);

  if (txR.status === 'error') {
    if (txR.message?.includes('not found')) notFound();
    return <Alert variant="danger">{txR.message}</Alert>;
  }

  const tx = txR.data;
  let counterpartyAccount = null;
  if (tx.counterparty_account_id) {
    const ca = await getAccountAction(tenantId, tx.counterparty_account_id);
    if (ca.status === 'success') counterpartyAccount = ca.data;
  }

  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;

  return (
    <TreasuryReceiptView
      transaction={tx}
      cashBoxes={cashR.status === 'success' ? cashR.data : []}
      bankAccounts={bankR.status === 'success' ? bankR.data : []}
      counterpartyAccount={counterpartyAccount}
      tenant={tenant}
    />
  );
}
