import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { redirect } from 'next/navigation';

// چاپ از صفحه‌ی مشاهده (نسخه‌ی کاغذی جدا، مانند چاپ سند حسابداری)
export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string; invoiceId: string }> }) {
  const { tenantId, kind, invoiceId } = await params;
  await requireRetailDocument(tenantId, 'invoice', kind, 'read');
  redirect(`/retail/${tenantId}/invoices/${kind}/${invoiceId}?print=1`);
}
