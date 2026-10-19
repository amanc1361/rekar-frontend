import { redirect } from 'next/navigation';
import { invoiceKind } from '@/features/store/invoices/kind';

export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string }> }) {
  const { tenantId, kind } = await params;
  redirect(`/tenants/${tenantId}/store/invoices?tab=${invoiceKind(kind)}`);
}
