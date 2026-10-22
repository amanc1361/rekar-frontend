/** Known operational documents stay in retail; unknown accounting sources are plain text. */
export function retailSourceHref(tenantId: string, module: string, docType: string, id: string): string | null {
  if (!id) return null;
  const base = `/retail/${tenantId}`;
  const type = docType.replace(/\.REVERSAL$/, '');
  if (module === 'STORE') {
    const paths: Record<string, string> = { SALE_INVOICE: 'invoices/sale', PURCHASE_INVOICE: 'invoices/purchase', SALE_RETURN: 'returns/sale-return', PURCHASE_RETURN: 'returns/purchase-return', PARTY_OPENING: 'customers' };
    return paths[type] ? `${base}/${paths[type]}/${id}` : null;
  }
  if (module === 'TREASURY' && ['RECEIPT', 'PAYMENT'].includes(type)) return `${base}/${type === 'RECEIPT' ? 'receipts' : 'payments'}/${id}`;
  return null;
}
