import { redirect } from 'next/navigation';
import { returnKind } from '@/features/store/returns/kind';
import { RETURN_KIND } from '@/features/store/returns/types';

export default async function Page({ params }: { params: Promise<{ tenantId: string; kind: string }> }) {
  const { tenantId, kind } = await params;
  redirect(`/tenants/${tenantId}/store/invoices?tab=${RETURN_KIND[returnKind(kind)].segment}`);
}
