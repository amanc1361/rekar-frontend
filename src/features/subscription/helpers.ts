import type { SubscriptionStatus, PaymentStatus } from '@/types/api';

export function subscriptionStatusLabel(s: SubscriptionStatus): string {
  return ({
    trial: 'دوره آزمایشی',
    active: 'فعال',
    expired: 'منقضی',
    cancelled: 'لغو شده',
  }[s]) || s;
}

export function subscriptionStatusColor(s: SubscriptionStatus): 'success' | 'warning' | 'danger' | 'default' {
  switch (s) {
    case 'active': return 'success';
    case 'trial': return 'warning';
    case 'expired':
    case 'cancelled': return 'danger';
    default: return 'default';
  }
}

export function paymentStatusLabel(s: PaymentStatus): string {
  return ({
    pending: 'در انتظار',
    redirected: 'هدایت به درگاه',
    paid: 'پرداخت شده',
    failed: 'ناموفق',
    verified: 'تأیید نهایی',
    refunded: 'بازگشت داده شده',
  }[s]) || s;
}

export function paymentStatusColor(s: PaymentStatus): 'success' | 'warning' | 'danger' | 'info' | 'default' {
  switch (s) {
    case 'verified':
    case 'paid': return 'success';
    case 'failed': return 'danger';
    case 'redirected': return 'info';
    case 'pending': return 'warning';
    default: return 'default';
  }
}

export function formatPriceIRR(amount: number): string {
  return new Intl.NumberFormat('fa-IR').format(amount) + ' ریال';
}

export function formatPriceTomanFromIRR(amount: number): string {
  return new Intl.NumberFormat('fa-IR').format(Math.floor(amount / 10)) + ' تومان';
}
