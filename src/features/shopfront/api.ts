'use server';

// API عمومی فروشگاه (بدون ورود)

import { apiFetch, getErrorMessage } from '@/lib/api';
import { ApiError } from '@/lib/api/errors';

type R<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string; statusCode?: number };
async function run<T>(fn: () => Promise<T>): Promise<R<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return {
      status: 'error',
      message: getErrorMessage(e),
      statusCode: e instanceof ApiError ? e.status : undefined,
    };
  }
}
const base = (sub: string) => `/public/shop/${encodeURIComponent(sub)}`;

export type ShopInfo = { name: string; cash_on_delivery: boolean; online_payment: boolean };
export type ProductCard = { id: string; code: string; title: string; short_desc: string; category: string; image: string; min_price: string | null; available: string; is_featured: boolean; variants: number };
export type Variant = { id: string; sku: string; attributes: { name: string; value: string }[]; price: string | null; available: string; image: string };
export type ProductDetail = { id: string; code: string; title: string; description: string; category: string; unit: string; images: string[]; variants: Variant[] };
export type ShippingOption = { id: string; name: string; description: string; cost_type: string; base_cost: string; free_above: string | null; estimated_days: string };
export type PublicOrder = {
  id: string; order_number: number; status: string; customer_name: string; mobile: string; city: string; address: string; shipping_name: string;
  shipping_cost: string; subtotal: string; total: string; payment_method: 'online' | 'cod'; paid_at: string | null; created_at: string; expires_at: string | null;
  lines: { variant_id: string; item_name: string; quantity: string; unit_price: string; line_total: string }[];
};
export type OrderInput = {
  client_request_id: string; customer_name: string; mobile: string; email: string; province: string; city: string; address: string; postal_code: string;
  note: string; shipping_method_id: string | null; payment_method: 'online' | 'cod'; lines: { variant_id: string; quantity: string }[];
  /** کد تأیید پیامکی موبایل (الزامی برای پرداخت در محل) */
  otp_code?: string;
};

// کاتالوگ، کالا، اطلاعات فروشگاه و روش‌های ارسال ۳۰ ثانیه ذخیره می‌شوند (ثبت سفارش قیمت و موجودی واقعی را کنترل می‌کند)
const cached = { next: { revalidate: 30 } } as const;
export const shopInfo = async (sub: string) => run(() => apiFetch<ShopInfo>(`${base(sub)}/`, { ...cached }));
export const shopCatalog = async (sub: string, q = '', page = 1) =>
  run(() => apiFetch<{ items: ProductCard[]; total: number }>(`${base(sub)}/products`, { query: { q, page: String(page), limit: '24' }, ...cached }));
export const shopProduct = async (sub: string, id: string) => run(() => apiFetch<ProductDetail>(`${base(sub)}/products/${id}`, { ...cached }));
export const shopShipping = async (sub: string) => run(() => apiFetch<ShippingOption[]>(`${base(sub)}/shipping-methods`, { ...cached }));
export const placeOrder = async (sub: string, body: OrderInput) => run(() => apiFetch<PublicOrder>(`${base(sub)}/orders`, { method: 'POST', body }));
export const trackOrder = async (sub: string, number: string, mobile: string) => run(() => apiFetch<PublicOrder>(`${base(sub)}/orders/${encodeURIComponent(number)}`, { query: { mobile } }));

/** آغاز پرداخت آنلاین (مسیر درگاه بیرون از /api/v1) ← نشانی درگاه */
export async function startPayment(sub: string, orderId: string): Promise<R<{ redirect_url: string }>> {
  const api = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/api\/v1\/?$/, '');
  try {
    const res = await fetch(`${api}/public/shop/${encodeURIComponent(sub)}/orders/${orderId}/payment/initiate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', cache: 'no-store' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return { status: 'error', message: j?.error?.message ?? 'آغاز پرداخت ممکن نشد' };
    return { status: 'success', data: j.data ?? j };
  } catch {
    return { status: 'error', message: 'اتصال به درگاه پرداخت ممکن نشد' };
  }
}

/** ارسال کد تأیید به موبایل (سفارش پرداخت در محل) */
export const requestOtp = async (sub: string, mobile: string) =>
  run(() => apiFetch<{ sent: boolean; expires_in: number }>(`${base(sub)}/otp`, { method: 'POST', body: { mobile } }));
