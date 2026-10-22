import { requireRetailDocument } from '@/features/retail/document-access';
import { requireRetailArea } from '@/features/retail/server';
import { redirect } from 'next/navigation';
import { returnKind } from '@/features/store/returns/kind';
import { RETURN_KIND } from '@/features/store/returns/types';

export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string }> }) {
  const { tenantId, kind } = await params;
  await requireRetailDocument(tenantId, 'return', kind, 'read');
  redirect(`/retail/${tenantId}/invoices?tab=${RETURN_KIND[returnKind(kind)].segment}`);
}
