import type { PurchaseDocType, PurchaseDocStatus, PurchasePaymentMethod } from '@/types/api';

export function getPurchaseDocTypeLabel(t: PurchaseDocType): string {
  switch (t) {
    case 'order':   return 'سفارش خرید';
    case 'invoice': return 'فاکتور خرید';
    case 'return':  return 'برگشت از خرید';
  }
}

export function getPurchaseStatusLabel(s: PurchaseDocStatus): string {
  switch (s) {
    case 'draft':     return 'پیش‌نویس';
    case 'confirmed': return 'تأیید شده';
    case 'invoiced':  return 'به فاکتور تبدیل شد';
    case 'voided':    return 'لغوشده';
  }
}

export function getPaymentMethodLabel(m: PurchasePaymentMethod): string {
  switch (m) {
    case 'cash':          return 'نقدی';
    case 'bank_transfer': return 'انتقال بانکی';
    case 'card':          return 'کارت‌خوان';
    case 'cheque':        return 'چک';
    case 'other':         return 'سایر';
  }
}


export const PURCHASE_DOC_TYPE_LABELS: Record<PurchaseDocType, string> = {
  order: 'سفارش خرید',
  invoice: 'فاکتور خرید',
  return: 'برگشت از خرید',
};
