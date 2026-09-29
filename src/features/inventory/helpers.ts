/**
 * Inventory helpers
 */

import type { InvDocType, InvDocStatus, ProductType } from '@/types/api';

// ── Document type labels ────────────────────────────────────────

export const DOC_TYPE_LABELS: Record<InvDocType, string> = {
  receipt:        'رسید (ورود)',
  issue:          'حواله (خروج)',
  transfer:       'انتقال بین انبار',
  adjustment_in:  'تعدیل افزایشی',
  adjustment_out: 'تعدیل کاهشی',
  return_in:      'برگشت از فروش',
  return_out:     'برگشت به تأمین‌کننده',
  opening:        'موجودی اولیه',
};

export const DOC_TYPE_SHORT: Record<InvDocType, string> = {
  receipt:        'رسید',
  issue:          'حواله',
  transfer:       'انتقال',
  adjustment_in:  'مازاد',
  adjustment_out: 'کسری',
  return_in:      'برگشتی فروش',
  return_out:     'برگشتی خرید',
  opening:        'اولیه',
};

// ── Status labels ───────────────────────────────────────────────

export const DOC_STATUS_LABELS: Record<InvDocStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس', variant: 'default' },
  confirmed: { label: 'تأیید شده', variant: 'success' },
  voided:    { label: 'لغوشده',     variant: 'danger' },
};

// ── Product type labels ─────────────────────────────────────────

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  goods:           'کالای آماده‌ی فروش',
  finished_goods:  'کالای ساخته‌شده',
  semi_finished:   'کالای نیمه‌ساخته',
  raw_material:    'مواد اولیه‌ی مستقیم',
  supplies:        'مواد کمکی و بسته‌بندی',
  spare_parts:     'قطعات و لوازم یدکی',
  consigned_out:   'مواد و کالای امانی نزد دیگران',
  consigned_in:    'کالای امانی دیگران',
  other_inventory: 'سایر موجودی‌ها',
  service:         'خدمات',
};

/** نُه نوع موجودی انبار — فرم کالا فقط این‌ها را پیشنهاد می‌دهد (خدمات جدا تعریف می‌شوند) */
export const INVENTORY_PRODUCT_TYPES: ProductType[] = [
  'goods', 'finished_goods', 'semi_finished', 'raw_material', 'supplies',
  'spare_parts', 'consigned_out', 'consigned_in', 'other_inventory',
];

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

// ── واحدهای اندازه‌گیری رایج ──────────────────────────────────────
// گروه‌بندی‌شده برای استفاده در منوی انتخاب واحد کالا.
// کاربر می‌تواند از این لیست انتخاب کند یا واحد دلخواه خود را تایپ کند.
export const COMMON_UNITS: { group: string; units: string[] }[] = [
  { group: 'شمارشی', units: ['عدد', 'دستگاه', 'جفت', 'دست', 'بسته', 'کارتن', 'جعبه', 'پالت', 'رول', 'شاخه', 'برگ', 'تخته'] },
  { group: 'وزنی', units: ['کیلوگرم', 'گرم', 'تن', 'مثقال'] },
  { group: 'حجمی', units: ['لیتر', 'میلی‌لیتر', 'مترمکعب', 'سی‌سی', 'بشکه'] },
  { group: 'طول', units: ['متر', 'سانتی‌متر', 'میلی‌متر', 'کیلومتر'] },
  { group: 'سطح', units: ['مترمربع', 'سانتی‌مترمربع'] },
];

// لیست تخت همه‌ی واحدها (برای بررسی اینکه واحد فعلی در لیست هست یا سفارشی)
export const ALL_COMMON_UNITS: string[] = COMMON_UNITS.flatMap((g) => g.units);
