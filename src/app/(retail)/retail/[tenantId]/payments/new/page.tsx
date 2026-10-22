import { VoucherNewPage } from '@/features/retail/FinancialPages';

export default function Page(props: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ purchase?: string }> }) {
  return <VoucherNewPage {...props} kind="payment" />;
}
