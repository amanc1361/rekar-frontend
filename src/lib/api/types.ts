/**
 * تایپ‌های پاسخ API — مطابق با backend Go
 * ساختار: { success, data, error?, meta? }
 */

export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: PaginationMeta;
};

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string>;
    /** فاز ۲ — اختیاری؛ قفل/محدودیت تلاش */
    retry_after_seconds?: number;
    locked_until?: string;
    attempts_remaining?: number;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export type PaginationMeta = {
  page: number;
  per_page: number;
  total: number;
};

/**
 * تنظیمات درخواست
 */
export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  headers?: Record<string, string>;
  /** اگر true باشد، توکن authorization اضافه نمی‌شود (برای endpoint های public) */
  skipAuth?: boolean;
  /** اگر true باشد و توکن تمام شد، تلاش refresh نمی‌شود */
  skipRefresh?: boolean;
  /** X-Tenant-ID header */
  tenantId?: string;
  /** برای fetch caching در Server Components */
  cache?: RequestCache;
  /** Next.js revalidate */
  next?: NextFetchRequestConfig;
};
