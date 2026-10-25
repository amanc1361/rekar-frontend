/**
 * Universal API Client
 *
 * این client هم در server (Server Components, Server Actions) و
 * هم در client (use client components) کار می‌کند.
 *
 * - در server: cookies را از next/headers می‌گیرد
 * - در client: cookies در fetch credentials='include' خودکار ارسال می‌شوند
 *   (چون httpOnly هستند و JS نمی‌تواند بخواند)
 *
 * نکته: همه request های authenticated باید از Server Action یا Route Handler عبور کنند
 * تا cookie httpOnly بتواند خوانده شود. این client صرفاً wrapper شدید لایه‌بندی شده‌ای است
 * برای تنظیم URL، body، query، error handling، و توکن.
 */

import { ApiError, NetworkError } from './errors';
import type { ApiResponse, RequestOptions } from './types';



//const API_URL = process.env.NEXT_PUBLIC_API_LOCAL_URL


  // const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';
    const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';



/**
 * apiFetch — تنها نقطه ارتباط با backend
 *
 * @param path — مسیر بدون prefix، مثل '/auth/login'
 * @param options — تنظیمات
 * @returns data از پاسخ موفق
 * @throws ApiError | NetworkError
 */
export async function apiFetch<T>(
  path: string,
  options: RequestOptions & { accessToken?: string } = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    query,
    headers = {},
    accessToken,
    tenantId,
    cache,
    next,
  } = options;

  // ساخت URL با query string
  const url = buildUrl(path, query);

  // تنظیم headers
  const finalHeaders: Record<string, string> = {
    'Accept': 'application/json',
    ...headers,
  };

  const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !multipart) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (accessToken) {
    finalHeaders['Authorization'] = `Bearer ${accessToken}`;
  }

  if (tenantId) {
    finalHeaders['X-Tenant-ID'] = tenantId;
  }

  // ساخت RequestInit
  const init: RequestInit & { next?: NextFetchRequestConfig } = {
    method,
    headers: finalHeaders,
  };

  if (body !== undefined) {
    init.body = multipart ? body as FormData : JSON.stringify(body);
  }

  if (cache) init.cache = cache;
  if (next) init.next = next;

  // اجرای fetch با مدیریت خطا
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (e) {
    throw new NetworkError(e instanceof Error ? e.message : 'fetch failed');
  }

  // خواندن response
  // 204 = No Content (logout, delete)
  if (response.status === 204) {
    return undefined as T;
  }

  // ابتدا متن خام را می‌خوانیم تا اگر JSON نبود، پیغام بهتری بدهیم
  const rawText = await response.text();

  let payload: ApiResponse<T>;
  try {
    payload = JSON.parse(rawText) as ApiResponse<T>;
  } catch {
    // پاسخ JSON نیست — این معمولاً وقتی اتفاق می‌افتد که:
    //   - chi router مسیر را پیدا نکرده (404 با "404 page not found" متن خام)
    //   - یا 500 panic بدون response.Error
    //   - یا proxy/gateway در میانه intercept کرده
    const fallbackMsg = response.status === 404
      ? `مسیر یافت نشد — ${path}`
      : response.status >= 500
        ? `خطای سرور (${response.status})`
        : `پاسخ نامعتبر از سرور (${response.status})`;
    throw new ApiError(
      response.status === 404 ? 'NOT_FOUND' : 'INVALID_RESPONSE',
      fallbackMsg,
      response.status
    );
  }

  if (!payload.success) {
    throw new ApiError(
      payload.error.code,
      payload.error.message,
      response.status,
      payload.error.details
    );
  }

  return payload.data;
}

/**
 * apiFetchWithMeta — برای endpoint های paginated
 */
export async function apiFetchWithMeta<T>(
  path: string,
  options: RequestOptions & { accessToken?: string } = {}
): Promise<{ data: T; meta?: PaginationMeta }> {
  // ساده‌ترین راه: response را مستقیم بگیریم
  const url = buildUrl(path, options.query);
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...options.headers,
  };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.accessToken) headers['Authorization'] = `Bearer ${options.accessToken}`;
  if (options.tenantId) headers['X-Tenant-ID'] = options.tenantId;

  const init: RequestInit & { next?: NextFetchRequestConfig } = {
    method: options.method ?? 'GET',
    headers,
  };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);
  if (options.cache) init.cache = options.cache;
  if (options.next) init.next = options.next;

  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (e) {
    throw new NetworkError(e instanceof Error ? e.message : 'fetch failed');
  }

  const payload = (await response.json()) as ApiResponse<T>;

  if (!payload.success) {
    throw new ApiError(
      payload.error.code,
      payload.error.message,
      response.status,
      payload.error.details
    );
  }

  return { data: payload.data, meta: payload.meta };
}

import type { PaginationMeta } from './types';

function buildUrl(path: string, query?: Record<string, string | number | undefined>): string {
  const url = new URL(API_URL + path);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}
