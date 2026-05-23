/**
 * Inventory helpers
 */

import type { InvDocType, InvDocStatus, ProductType, ValuationMethod } from '@/types/api';

// ── Document type labels ────────────────────────────────────────

export const DOC_TYPE_LABELS: Record<InvDocType, string> = {
  receipt:        'رسید (ورود)',
  issue:          'حواله (خروج)',
  transfer:       'انتقال بین انبار',
  adjustment_in:  'تعدیل افزایشی',
  adjustment_out: 'تعدیل کاهشی',
  return_in:      'برگشت از فروش',
  return_out:     'برگشت به تأمین‌کننده',
  opening:        'موجودی آغازین',
};

export const DOC_TYPE_SHORT: Record<InvDocType, string> = {
  receipt:        'رسید',
  issue:          'حواله',
  transfer:       'انتقال',
  adjustment_in:  'مازاد',
  adjustment_out: 'کسری',
  return_in:      'برگشتی فروش',
  return_out:     'برگشتی خرید',
  opening:        'آغازین',
};

// ── Status labels ───────────────────────────────────────────────

export const DOC_STATUS_LABELS: Record<InvDocStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس', variant: 'default' },
  confirmed: { label: 'تأیید شده', variant: 'success' },
  voided:    { label: 'باطل',     variant: 'danger' },
};

// ── Product type labels ─────────────────────────────────────────

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  goods:           'کالا',
  service:         'خدمت',
  raw_material:    'مواد اولیه',
  semi_finished:   'محصول نیمه‌ساخته',
  finished_goods:  'محصول نهایی',
};

// ── Valuation method labels ─────────────────────────────────────

export const VALUATION_LABELS: Record<ValuationMethod, string> = {
  fifo:             'اولین وارده، اولین صادره (FIFO)',
  weighted_average: 'میانگین موزون',
  moving_average:   'میانگین متحرک',
};

export const DOC_TYPES_WITH_COUNTERPARTY_ACCOUNT: InvDocType[] = [
  'receipt',
  'issue',
  'return_in',
  'return_out',
  'opening',
];

// ── Determines which warehouse fields needed ────────────────────

export function getWarehouseFields(docType: InvDocType): {
  needsSource: boolean;
  needsDestination: boolean;
} {
  switch (docType) {
    case 'receipt':
    case 'adjustment_in':
    case 'return_in':
    case 'opening':
      return { needsSource: false, needsDestination: true };
    case 'issue':
    case 'adjustment_out':
    case 'return_out':
      return { needsSource: true, needsDestination: false };
    case 'transfer':
      return { needsSource: true, needsDestination: true };
    default:
      return { needsSource: false, needsDestination: false };
  }
}

// ── isIncomingDoc — آیا سند موجودی را افزایش می‌دهد ───────────────

export function isIncomingDoc(docType: InvDocType): boolean {
  return ['receipt', 'adjustment_in', 'return_in', 'opening'].includes(docType);
}
