import type { OrderStatus } from './actions';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'در انتظار پرداخت', paid: 'پرداخت‌شده', processing: 'در حال آماده‌سازی', shipped: 'ارسال‌شده',
  delivered: 'تحویل‌شده', cancelled: 'لغوشده', expired: 'منقضی (پرداخت نشد)',
  returned: 'برگشت ثبت‌شده', refunded: 'وجه مستردشده',
};
export const STATUS_VARIANT: Record<OrderStatus, 'warning' | 'success' | 'info' | 'danger' | 'default'> = {
  pending_payment: 'warning', paid: 'info', processing: 'info', shipped: 'info', delivered: 'success', cancelled: 'danger', expired: 'default',
  returned: 'warning', refunded: 'success',
};
/** مراحل مجاز بعدی (هم‌خوان با بک‌اند) */
export const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string; danger?: boolean }[]>> = {
  pending_payment: [{ to: 'cancelled', label: 'لغو سفارش', danger: true }],
  paid: [{ to: 'processing', label: 'شروع آماده‌سازی' }, { to: 'shipped', label: 'ثبت ارسال' }],
  processing: [{ to: 'shipped', label: 'ثبت ارسال' }, { to: 'cancelled', label: 'لغو سفارش', danger: true }],
  shipped: [{ to: 'delivered', label: 'ثبت تحویل' }],
};
export const PAYMENT_LABEL = { online: 'پرداخت آنلاین', cod: 'پرداخت در محل' } as const;
