export type InvoiceTab = 'purchase' | 'sale' | 'proforma' | 'purchase-return' | 'sale-return';

export const INVOICE_TABS: ReadonlyArray<{ key: InvoiceTab; label: string; ready: boolean }> = [
  { key: 'purchase', label: 'خرید', ready: true },
  { key: 'sale', label: 'فروش', ready: true },
  { key: 'proforma', label: 'پیش‌فاکتور', ready: true },
  { key: 'purchase-return', label: 'برگشت از خرید', ready: true },
  { key: 'sale-return', label: 'برگشت از فروش', ready: true },
];
