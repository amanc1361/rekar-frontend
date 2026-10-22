import { VoucherDetailPage } from '@/features/retail/FinancialPages';

export default function Page(props: { params: Promise<{ tenantId: string; voucherId: string }> }) {
  return <VoucherDetailPage {...props} kind="payment" />;
}
