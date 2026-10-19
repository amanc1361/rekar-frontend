import { redirect } from 'next/navigation';

/** مسیر میانی (مسیرنما) ← فهرست مربوط */
export default async function Page({ params }: { params: Promise<{ tenantId: string; direction: string }> }) {
  const { tenantId, direction } = await params;
  redirect(`/tenants/${tenantId}/treasury/cheques?tab=${direction === 'issued' ? 'issued' : 'received'}`);
}
