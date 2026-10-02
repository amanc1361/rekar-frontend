import { redirect } from 'next/navigation';

// ماژول خرید حذف شد؛ خرید بخشی از ماژول «فروشگاه» است
export default async function PurchasesPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/sales`);
}
