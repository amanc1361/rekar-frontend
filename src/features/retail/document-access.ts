import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { loadRetailContext } from './server';
import { canReadRetailDocument, canWriteRetailDocument, type DocumentAction, type DocumentFamily } from './documents';

export async function requireRetailDocument(tenantId: string, family: DocumentFamily, segment: string, action: DocumentAction) {
  if (!(family === 'invoice' ? ['sale', 'purchase', 'proforma'] : ['sale-return', 'purchase-return']).includes(segment)) notFound();
  const context = await loadRetailContext(tenantId);
  if (!(action === 'read' ? canReadRetailDocument(context.access, family, segment) : canWriteRetailDocument(context.access, family, segment, action))) redirect(`/retail/${tenantId}?denied=1`);
  return context;
}
