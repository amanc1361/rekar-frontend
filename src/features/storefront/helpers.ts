/**
 * Storefront helpers — label maps و status flow
 */
import type {
  CustomerOrderStatus,
  CustomerOrderPaymentMethod,
} from '@/types/api';

// ── Status labels با variant رنگی ───────────────────────────────

export const ORDER_STATUS_LABELS: Record<
  CustomerOrderStatus,
  { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  pending_payment: { label: 'در انتظار پرداخت', variant: 'warning' },
  paid:            { label: 'پرداخت شده',        variant: 'info' },
  preparing:       { label: 'در حال آماده‌سازی', variant: 'info' },
  shipped:         { label: 'ارسال شد',           variant: 'info' },
  delivered:       { label: 'تحویل داده شد',     variant: 'success' },
  cancelled:       { label: 'لغو شده',            variant: 'danger' },
  refunded:        { label: 'مرجوع شده',          variant: 'default' },
};

// ── Payment method labels ───────────────────────────────────────

export const PAYMENT_METHOD_LABELS: Record<CustomerOrderPaymentMethod, string> = {
  cod:            'پرداخت در محل',
  online_gateway: 'درگاه آنلاین',
  card_to_card:   'کارت به کارت',
  manual:         'دستی',
};

// ── Status flow: transitions مجاز ───────────────────────────────
//
// هر وضعیت می‌تواند به چه وضعیت‌هایی برود؟
// این برای validation client-side استفاده می‌شود — backend هم همین
// را enforce می‌کند.
export const ALLOWED_TRANSITIONS: Record<CustomerOrderStatus, CustomerOrderStatus[]> = {
  pending_payment: ['paid', 'cancelled'],
  paid:            ['preparing', 'cancelled', 'refunded'],
  preparing:       ['shipped', 'cancelled'],
  shipped:         ['delivered', 'refunded'],
  delivered:       ['refunded'],
  cancelled:       [],
  refunded:        [],
};

// ── متن transition button (action verb) ──────────────────────────

export const TRANSITION_VERB: Record<CustomerOrderStatus, string> = {
  pending_payment: 'بازگشت به انتظار',
  paid:            'علامت‌گذاری به‌عنوان پرداخت‌شده',
  preparing:       'شروع آماده‌سازی',
  shipped:         'ثبت ارسال',
  delivered:       'ثبت تحویل',
  cancelled:       'لغو سفارش',
  refunded:        'ثبت مرجوعی',
};

// ── timeline checkpoints (برای نمایش visual progress) ───────────

export const STATUS_TIMELINE: CustomerOrderStatus[] = [
  'paid', 'preparing', 'shipped', 'delivered',
];

// ── Payment provider labels ──────────────────────────────────────

export const PAYMENT_PROVIDER_LABELS: Record<string, { name: string; logo?: string }> = {
  zarinpal: { name: 'زرین‌پال' },
  zibal:    { name: 'زیبال' },
  payping:  { name: 'پی‌پینگ' },
  parsian:  { name: 'بانک پارسیان' },
  idpay:    { name: 'آیدی‌پی (غیرفعال)' },
};

export const SUPPORTED_PROVIDERS = ['zarinpal', 'zibal', 'payping', 'parsian'] as const;
