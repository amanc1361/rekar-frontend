"use server";

// API عمومی فروشگاه (بدون ورود)

import { apiFetch, getErrorMessage } from "@/lib/api";
import { ApiError } from "@/lib/api/errors";
import { cookies } from "next/headers";
import type { TemplatePackage } from "./templates";
import type { ModulePackage, PagePackage } from "@/features/shop/actions";
import { customerSessionCookie } from "./customer-server";

type R<T> =
  | { status: "success"; data: T }
  | { status: "error"; message: string; statusCode?: number };
async function run<T>(fn: () => Promise<T>): Promise<R<T>> {
  try {
    return { status: "success", data: await fn() };
  } catch (e) {
    return {
      status: "error",
      message: getErrorMessage(e),
      statusCode: e instanceof ApiError ? e.status : undefined,
    };
  }
}
const base = (sub: string) => `/public/shop/${encodeURIComponent(sub)}`;

export type ShopInfo = {
  name: string;
  cash_on_delivery: boolean;
  online_payment: boolean;
  template_key: string;
  theme_color: string;
  logo_url: string;
  cover_url: string;
  tagline: string;
  description: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  instagram_handle: string;
  telegram_handle: string;
  meta_title: string;
  meta_description: string;
  navigation_items: { label: string; url: string }[];
  footer_text: string;
  show_contact_in_footer: boolean;
  seo_indexable: boolean;
  template?: TemplatePackage;
  modules: ModulePackage[];
};
export type ProductCard = {
  id: string;
  code: string;
  title: string;
  short_desc: string;
  category: string;
  image: string;
  min_price: string | null;
  available: string;
  is_featured: boolean;
  variants: number;
};
export type Variant = {
  id: string;
  sku: string;
  attributes: { name: string; value: string }[];
  price: string | null;
  available: string;
  image: string;
};
export type ProductDetail = {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  unit: string;
  images: string[];
  variants: Variant[];
};
export type ShippingOption = {
  id: string;
  name: string;
  description: string;
  cost_type: string;
  base_cost: string;
  free_above: string | null;
  estimated_days: string;
};
export type PublicOrder = {
  id: string;
  order_number: number;
  status: string;
  customer_name: string;
  mobile: string;
  city: string;
  address: string;
  shipping_name: string;
  shipping_cost: string;
  subtotal: string;
  total: string;
  payment_method: "online" | "cod";
  paid_at: string | null;
  created_at: string;
  expires_at: string | null;
  shipping_carrier?:string;shipping_tracking_code?:string;shipping_tracking_url?:string;discount_amount?:string;coupon_code?:string;
  lines: {
    variant_id: string;
    item_name: string;
    quantity: string;
    unit_price: string;
    line_total: string;
  }[];
};
export type CustomerProfile = { mobile: string; customer_name: string; email: string; addresses: { province: string; city: string; address: string; postal_code: string }[] };
export type CustomerReturnRequest = { id: string; order_id: string; order_number: number; reason: string; status: "pending" | "processing" | "approved" | "rejected"; lines?:{variant_id:string;quantity:string}[];refund_amount?:string;refund_id?:string; admin_note: string; reviewed_at?: string; created_at: string };
export type OrderInput = {
  client_request_id: string;
  customer_name: string;
  mobile: string;
  email: string;
  province: string;
  city: string;
  address: string;
  postal_code: string;
  note: string;
  shipping_method_id: string | null;
  payment_method: "online" | "cod";
  lines: { variant_id: string; quantity: string }[];
  /** کد تأیید پیامکی موبایل (الزامی برای پرداخت در محل) */
  otp_code?: string;
 coupon_code?:string;
};

// کاتالوگ، کالا، اطلاعات فروشگاه و روش‌های ارسال ۳۰ ثانیه ذخیره می‌شوند (ثبت سفارش قیمت و موجودی واقعی را کنترل می‌کند)
const cached = { next: { revalidate: 30 } } as const;
export const shopInfo = async (sub: string) =>
  run(() => apiFetch<ShopInfo>(`${base(sub)}/`, { ...cached }));
export const shopCatalog = async (
  sub: string,
  q = "",
  page = 1,
  categoryId = "",
 filters: Record<string,string> = {},
) =>
  run(() =>
    apiFetch<{ items: ProductCard[]; total: number }>(`${base(sub)}/products`, {
      query: {
        ...filters,
        q,
        page: String(page),
        limit: "24",
        category_id: categoryId || undefined,
      },
      ...cached,
    }),
  );
export const shopFeatured = async (sub: string) =>
  run(() =>
    apiFetch<{ items: ProductCard[]; total: number }>(`${base(sub)}/featured`, {
      ...cached,
    }),
  );
export type ShopCategory = { id: string; name: string; products: number };
export type StorefrontSitemapEntry = { kind: "product" | "page"; id?: string; slug?: string; updated_at: string };
export const shopCategories = async (sub: string) =>
  run(() => apiFetch<ShopCategory[]>(`${base(sub)}/categories`, { ...cached }));
export const shopSitemap = async (sub: string) =>
  run(() => apiFetch<StorefrontSitemapEntry[]>(`${base(sub)}/sitemap`, { next: { revalidate: 300 } }));
export const shopPage = async (sub: string, slug: string) =>
  run(() =>
    apiFetch<PagePackage>(`${base(sub)}/pages/${encodeURIComponent(slug)}`, {
      ...cached,
    }),
  );
export const shopProduct = async (sub: string, id: string) =>
  run(() =>
    apiFetch<ProductDetail>(`${base(sub)}/products/${id}`, { ...cached }),
  );
export const shopShipping = async (sub: string) =>
  run(() =>
    apiFetch<ShippingOption[]>(`${base(sub)}/shipping-methods`, { ...cached }),
  );
export const placeOrder = async (sub: string, body: OrderInput) => {
  const token = (await cookies()).get(customerSessionCookie(sub))?.value;
  return run(() =>
    apiFetch<PublicOrder>(`${base(sub)}/orders`, {
      method: "POST",
      body,
      headers: token ? { "X-Rekar-Customer-Session": token } : undefined,
    }),
  );
};
export const trackOrder = async (sub: string, number: string, mobile: string) => {
  const token = (await cookies()).get(customerSessionCookie(sub))?.value;
  return run(() =>
    apiFetch<PublicOrder>(`${base(sub)}/orders/${encodeURIComponent(number)}/track`, {
      method: "POST",
      body: { mobile },
      headers: token ? { "X-Rekar-Customer-Session": token } : undefined,
    }),
  );
};

/** آغاز پرداخت آنلاین (مسیر درگاه بیرون از /api/v1) ← نشانی درگاه */
export async function startPayment(
  sub: string,
  orderId: string,
): Promise<R<{ redirect_url: string }>> {
  const api = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(
    /\/api\/v1\/?$/,
    "",
  );
  try {
    const res = await fetch(
      `${api}/public/shop/${encodeURIComponent(sub)}/orders/${orderId}/payment/initiate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
      },
    );
    const j = await res.json().catch(() => ({}));
    if (!res.ok)
      return {
        status: "error",
        message: j?.error?.message ?? "آغاز پرداخت ممکن نشد",
      };
    return { status: "success", data: j.data ?? j };
  } catch {
    return { status: "error", message: "اتصال به درگاه پرداخت ممکن نشد" };
  }
}

/** ارسال کد تأیید به موبایل (سفارش پرداخت در محل) */
export const requestOtp = async (sub: string, mobile: string) =>
  run(() =>
    apiFetch<{ sent: boolean; expires_in: number }>(`${base(sub)}/otp`, {
      method: "POST",
      body: { mobile },
    }),
  );

export const shopFilters=async(sub:string)=>run(()=>apiFetch<import("./GrowthUI").FilterOptions>(`${base(sub)}/growth/filters`,{...cached}));
