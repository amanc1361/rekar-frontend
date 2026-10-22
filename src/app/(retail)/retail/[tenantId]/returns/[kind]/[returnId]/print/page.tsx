import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { redirect } from 'next/navigation';

// چاپ از صفحه‌ی مشاهده (نسخه‌ی کاغذی جدا، مانند چاپ سند حسابداری)
export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string; returnId: string }> }) {
  const { tenantId, kind, returnId } = await params;
  await requireRetailDocument(tenantId, 'return', kind, 'read');
  redirect(`/retail/${tenantId}/returns/${kind}/${returnId}?print=1`);
}
