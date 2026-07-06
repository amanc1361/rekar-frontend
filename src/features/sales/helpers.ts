/**
 * Sales helpers
 */
import type { SalesDocType, SalesDocStatus, PaymentMethod } from '@/types/api';

export const SALES_DOC_TYPE_LABELS: Record<SalesDocType, string> = {
  quote:   'پیش‌فاکتور',
  order:   'سفارش فروش',
  invoice: 'فاکتور فروش',
  return:  'برگشت از فروش',
};

export const SALES_STATUS_LABELS: Record<SalesDocStatus, { label: string; variant: 'default' | 'success' | 'info' | 'warning' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس',  variant: 'default' },
  confirmed: { label: 'ثبت شده',   variant: 'success' },
  invoiced:  { label: 'فاکتور شده', variant: 'info' },
  voided:    { label: 'لغوشده',      variant: 'danger' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash:          'نقد',
  card:          'کارت',
  cheque:        'چک',
  bank_transfer: 'حواله بانکی',
  online:        'پرداخت آنلاین',
};
