import { redirect } from 'next/navigation';

// ماژول «سامانه مالیاتی» ← سامانه مودیان مالیاتی
export default async function TaxPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/tax/moadian`);
}
