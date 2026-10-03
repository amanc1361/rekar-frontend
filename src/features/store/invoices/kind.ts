import { notFound } from 'next/navigation';
import type { InvoiceKind } from './types';

/** بخش مسیر فاکتور → نوع (مسیر نامعتبر ← ۴۰۴) */
export function invoiceKind(segment: string): InvoiceKind {
  if (segment === 'purchase' || segment === 'sale' || segment === 'proforma') return segment;
  notFound();
}
