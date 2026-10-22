import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { redirect } from 'next/navigation';
import { invoiceKind } from '@/features/store/invoices/kind';

export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string }> }) {
  const { tenantId, kind } = await params;
  await requireRetailDocument(tenantId, 'invoice', kind, 'read');
  redirect(`/retail/${tenantId}/invoices?tab=${invoiceKind(kind)}`);
}
