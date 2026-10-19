import { redirect } from 'next/navigation';

// چاپ از صفحه‌ی مشاهده (نسخه‌ی کاغذی جدا، مانند چاپ سند حسابداری)
export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string; invoiceId: string }> }) {
  const { tenantId, kind, invoiceId } = await params;
  redirect(`/tenants/${tenantId}/store/invoices/${kind}/${invoiceId}?print=1`);
}
