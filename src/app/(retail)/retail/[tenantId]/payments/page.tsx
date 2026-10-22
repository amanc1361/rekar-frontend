import { VoucherListPage } from '@/features/retail/FinancialPages';

export default function Page(props: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ q?: string; page?: string }> }) {
  return <VoucherListPage {...props} kind="payment" />;
}
