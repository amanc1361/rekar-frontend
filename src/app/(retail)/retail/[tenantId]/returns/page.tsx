import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { redirect } from 'next/navigation';

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailArea(tenantId, 'invoices');
  redirect(`/retail/${tenantId}/invoices?tab=sale-return`);
}
