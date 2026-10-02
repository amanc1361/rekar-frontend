import { redirect } from 'next/navigation';

// مسیر breadcrumb «فروشگاه» ← صفحه‌ی ماژول فروشگاه
export default async function StorePage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/sales`);
}
