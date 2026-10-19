import { redirect } from 'next/navigation';

/** مسیر میانی (مسیرنما) ← فهرست مربوط */
export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string }> }) {
  const { tenantId, kind } = await params;
  redirect(`/tenants/${tenantId}/treasury/vouchers?tab=${kind === 'payment' ? 'payment' : 'receipt'}`);
}
