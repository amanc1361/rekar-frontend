// Visitor PWA — client-side API wrapper
//
// تفاوت با lib/api معمولی:
//   - token از localStorage خوانده می‌شود (نه cookie httpOnly)
//   - مستقیماً client-side استفاده می‌شود (نه از Server Action)
//   - چون visitor PWA است، نیاز به SSR auth ندارد

import { getVisitorToken, clearVisitorSession } from '../lib/session';

const API_URL =
  (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_API_LOCAL_URL) ||
  process.env.NEXT_PUBLIC_API_LOCAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  '/api/v1';

export class VisitorApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type VisitorRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** اگر true باشد، حتی بدون token هم می‌فرستد (برای login) */
  noAuth?: boolean;
};

export async function visitorFetch<T>(
  path: string,
  options: VisitorRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, query, noAuth = false } = options;

  // build URL
  const base = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  let url = base + cleanPath;
  if (query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') params.set(k, String(v));
    }
    const qs = params.toString();
    if (qs) url += '?' + qs;
  }

  const headers: Record<string, string> = { Accept: 'application/json' };

  if (!noAuth) {
    const token = getVisitorToken();
    if (!token) {
      throw new VisitorApiError('NO_TOKEN', 'لطفاً مجدداً وارد شوید', 401);
    }
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    throw new VisitorApiError(
      'NETWORK_ERROR',
      e instanceof Error ? e.message : 'fetch failed',
      0,
    );
  }

  if (response.status === 204) return undefined as T;

  let payload: { success: boolean; data?: T; error?: { code: string; message: string } };
  try {
    payload = await response.json();
  } catch {
    throw new VisitorApiError('INVALID_RESPONSE', 'پاسخ نامعتبر از سرور', response.status);
  }

  if (!payload.success) {
    const code = payload.error?.code ?? 'UNKNOWN';
    const msg = payload.error?.message ?? 'خطای نامشخص';
    // اگر token منقضی شده، session را پاک کن
    if (response.status === 401) {
      clearVisitorSession();
    }
    throw new VisitorApiError(code, msg, response.status);
  }

  return payload.data as T;
}

export function getVisitorErrorMessage(e: unknown): string {
  if (e instanceof VisitorApiError) return e.message;
  if (e instanceof Error) return e.message;
  return 'خطای نامشخص';
}
