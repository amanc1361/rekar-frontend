/**
 * Public catalog — پلن‌ها و ماژول‌های عمومی برای صفحه فرود
 *
 * این داده از endpoint عمومی و بدون احراز هویت گرفته می‌شود:
 *   GET {NEXT_PUBLIC_API_URL}/public/catalog
 * و برای نمایش قیمت‌های واقعی (تعریف‌شده توسط ادمین) در لندینگ استفاده می‌شود.
 *
 * قیمت‌ها به ریال هستند؛ نمایش سایت به تومان است (تقسیم بر ۱۰).
 */

// ── قیمت‌گذاری ماژولی (برای ماشین‌حساب لندینگ) ──────────────────

export type PublicModulePrice = {
  code: string;
  name: string;
  description: string;
  monthly_price: string;
  /** تخفیف ثابت ماژول (درصد) */
  discount_percent: string;
  is_core: boolean;
  requires: string[];
};

export type PublicPeriod = {
  code: string;
  name: string;
  months: number;
  discount_percent: string;
};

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
  /** قیمت ماژولی — برای ماشین‌حساب قیمت در لندینگ */
  pricing: PublicModulePrice[];
  periods: PublicPeriod[];
  vat: { enabled: boolean; rate_percent: string };
};

const EMPTY_CATALOG: PublicCatalog = { modules: [], plans: [], pricing: [], periods: [], vat: { enabled: false, rate_percent: '0' } };

type CatalogEnvelope = {
  success?: boolean;
  data?: Partial<PublicCatalog> | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCatalogFeature(value: unknown): value is PublicCatalogFeature {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.module_code === 'string' &&
    typeof value.feature_code === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.price_irr === 'number' &&
    typeof value.discount_percent === 'number' &&
    typeof value.final_price === 'number'
  );
}

function isCatalogModule(value: unknown): value is PublicCatalogModule {
  return (
    isRecord(value) &&
    typeof value.code === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.sort_order === 'number' &&
    typeof value.is_active === 'boolean' &&
    typeof value.price_irr === 'number' &&
    typeof value.discount_percent === 'number' &&
    typeof value.final_price === 'number' &&
    Array.isArray(value.features) &&
    value.features.every(isCatalogFeature)
  );
}

function isCatalogPlan(value: unknown): value is PublicCatalogPlan {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.code === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.duration_days === 'number' &&
    typeof value.price_irr === 'number' &&
    typeof value.discount_percent === 'number' &&
    typeof value.final_price === 'number' &&
    typeof value.is_active === 'boolean' &&
    typeof value.max_users === 'number' &&
    typeof value.display_order === 'number' &&
    Array.isArray(value.modules) &&
    value.modules.every((moduleCode) => typeof moduleCode === 'string') &&
    Array.isArray(value.features) &&
    value.features.every((featureCode) => typeof featureCode === 'string')
  );
}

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
      modules: Array.isArray(payload.data.modules)
        ? payload.data.modules.filter(isCatalogModule)
        : [],
      plans: Array.isArray(payload.data.plans)
        ? payload.data.plans.filter(isCatalogPlan)
        : [],
      pricing: Array.isArray(payload.data.pricing) ? payload.data.pricing : [],
      periods: Array.isArray(payload.data.periods) ? payload.data.periods : [],
      vat: isRecord(payload.data.vat)
        ? { enabled: payload.data.vat.enabled === true, rate_percent: String(payload.data.vat.rate_percent ?? '0') }
        : { enabled: false, rate_percent: '0' },
    };
  } catch {
    return EMPTY_CATALOG;
  }
}
