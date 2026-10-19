import { redirect } from 'next/navigation';

// ماژول فروشگاه ← پیشخوان
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/store/dashboard`);
}
