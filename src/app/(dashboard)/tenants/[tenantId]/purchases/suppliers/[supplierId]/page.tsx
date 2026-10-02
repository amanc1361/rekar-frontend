import { redirect } from 'next/navigation';

// supplier_id اسناد خرید همان شناسه‌ی طرف حساب است
export default async function Page({ params }: { params: Promise<{ tenantId: string; supplierId: string }> }) {
  const { tenantId, supplierId } = await params;
  redirect(`/tenants/${tenantId}/store/parties/${supplierId}`);
}
