/** پیوند سند مبدأ ردیف دفتر (Drill-down) — مشترک گزارش‌های دفتر (خزانه، طرف حساب) — نوع ناشناخته ← سند حسابداری؛ سند معکوس ← مدرک اصلی */
export function sourceHref(tenantId: string, module: string, docType: string, docId: string, entryId: string): string {
  const b = `/tenants/${tenantId}`;
  const t = docType.replace(/\.REVERSAL$/, '');
  if (docId) {
    if (module === 'TREASURY') {
      if (t === 'RECEIPT') return `${b}/treasury/vouchers/receipt/${docId}`;
      if (t === 'PAYMENT') return `${b}/treasury/vouchers/payment/${docId}`;
      if (t === 'TRANSFER') return `${b}/treasury/internal-transfers/${docId}`;
    }
    if (module === 'STORE') {
      if (t === 'SALE_INVOICE') return `${b}/store/invoices/sale/${docId}`;
      if (t === 'PURCHASE_INVOICE') return `${b}/store/invoices/purchase/${docId}`;
      if (t === 'SALE_RETURN') return `${b}/store/returns/sale/${docId}`;
      if (t === 'PURCHASE_RETURN') return `${b}/store/returns/purchase/${docId}`;
      if (t === 'PARTY_OPENING') return `${b}/store/parties/${docId}`;
    }
  }
  return `${b}/accounting/journal/${entryId}`;
}
