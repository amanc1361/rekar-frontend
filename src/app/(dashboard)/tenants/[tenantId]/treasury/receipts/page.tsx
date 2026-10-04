import { redirect } from 'next/navigation';

/** مسیر میانی (مسیرنما) ← فهرست مربوط */
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/treasury/vouchers?tab=receipt`);
}
