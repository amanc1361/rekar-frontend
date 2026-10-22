import { canUseRetailArea, type RetailAccess } from './access';
export type DocumentFamily = 'invoice' | 'return';
export type DocumentAction = 'read' | 'create' | 'update' | 'delete';
export function canReadRetailDocument(access: RetailAccess, family: DocumentFamily, segment: string) {
  return canWriteRetailDocument(access, family, segment, 'read');
}
export function canWriteRetailDocument(access: RetailAccess, family: DocumentFamily, segment: string, action: DocumentAction) {
  if (!(family === 'invoice' ? ['sale', 'purchase', 'proforma'] : ['sale-return', 'purchase-return']).includes(segment)) return false;
  const kind = segment.replace('-return', '');
  if (!canUseRetailArea(access, 'invoices')) return false;
  return access.isOwner || access.permissions.has('*') || access.permissions.has(`store:${kind}:${action}`);
}
