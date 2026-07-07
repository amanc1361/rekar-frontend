/**
 * Public catalog — پلن‌ها و ماژول‌های عمومی برای صفحه فرود
 *
 * این داده از endpoint عمومی و بدون احراز هویت گرفته می‌شود:
 *   GET {NEXT_PUBLIC_API_URL}/public/catalog
 * و برای نمایش قیمت‌های واقعی (تعریف‌شده توسط ادمین) در لندینگ استفاده می‌شود.
 *
 * قیمت‌ها به ریال هستند؛ نمایش سایت به تومان است (تقسیم بر ۱۰).
 */

export type PublicCatalogFeature = {
  id: string;
  module_code: string;
  feature_code: string;
  name: string;
  description: string;
  price_irr: number;
  discount_percent: number;
  final_price: number;
};

export type PublicCatalogModule = {
  code: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  price_irr: number;
  discount_percent: number;
  final_price: number;
  features: PublicCatalogFeature[];
};

export type PublicCatalogPlan = {
  id: string;
  code: string;
  name: string;
  description: string;
  duration_days: number;
  price_irr: number;
  discount_percent: number;
  final_price: number;
  is_active: boolean;
  modules: string[];
  features: string[];
  max_users: number;
  display_order: number;
};

export type PublicCatalog = {
  modules: PublicCatalogModule[];
  plans: PublicCatalogPlan[];
};

const EMPTY_CATALOG: PublicCatalog = { modules: [], plans: [] };

type CatalogEnvelope = {
  success?: boolean;
  data?: Partial<PublicCatalog> | null;
};

/**
 * fetchPublicCatalog — واکشی سمت سرور کاتالوگ عمومی.
 *
 * هرگز throw نمی‌کند؛ در صورت هر خطا (بک‌اند خاموش، پاسخ نامعتبر و ...)
 * کاتالوگ خالی برمی‌گرداند تا صفحه فرود به محتوای ثابت (fallback) برگردد.
 */
export async function fetchPublicCatalog(): Promise<PublicCatalog> {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return EMPTY_CATALOG;

  try {
    const res = await fetch(`${base}/public/catalog`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 300 },
    });
    if (!res.ok) return EMPTY_CATALOG;

    const payload = (await res.json()) as CatalogEnvelope;
    if (!payload?.success || !payload.data) return EMPTY_CATALOG;

    return {
      modules: Array.isArray(payload.data.modules) ? payload.data.modules : [],
      plans: Array.isArray(payload.data.plans) ? payload.data.plans : [],
    };
  } catch {
    return EMPTY_CATALOG;
  }
}
