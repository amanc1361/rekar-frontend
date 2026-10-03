import { redirect } from 'next/navigation';

// چاپ از صفحه‌ی مشاهده (نسخه‌ی کاغذی جدا، مانند چاپ سند حسابداری)
export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string; returnId: string }> }) {
  const { tenantId, kind, returnId } = await params;
  redirect(`/tenants/${tenantId}/store/returns/${kind}/${returnId}?print=1`);
}
