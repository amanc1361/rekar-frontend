import { redirect } from 'next/navigation';

// customer_id اسناد فروش همان شناسه‌ی طرف حساب است
export default async function Page({ params }: { params: Promise<{ tenantId: string; customerId: string }> }) {
  const { tenantId, customerId } = await params;
  redirect(`/tenants/${tenantId}/store/parties/${customerId}`);
}
