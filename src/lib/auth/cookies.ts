/**
 * مدیریت cookie های session
 *
 * این فایل فقط در Server (Server Actions, Route Handlers, Server Components) قابل استفاده است
 * چون از 'next/headers' استفاده می‌کند.
 *
 * Architecture:
 *   - access_token (httpOnly): توکن دسترسی، عمر کوتاه (15 دقیقه)
 *   - refresh_token (httpOnly): توکن تازه‌سازی، عمر بلند (7 روز)
 *
 * هر دو SameSite=Lax (در prod=Strict اگر فرانت و بک هم-دامنه هستند)
 */
import { cookies } from 'next/headers';

const ACCESS_COOKIE = 'rekar_access';
const REFRESH_COOKIE = 'rekar_refresh';

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
const isHttpsApp = appUrl.startsWith('https://');
const useSecureCookies = process.env.NODE_ENV === 'production' ? isHttpsApp || !appUrl : false;

export type Tokens = {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number; // ثانیه
  refreshExpiresIn: number; // ثانیه
};

/**
 * setAuthCookies — ست کردن کوکی‌های session بعد از login/verify-otp
 */
export async function setAuthCookies(tokens: Tokens): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure: useSecureCookies,
    sameSite: 'lax',
    path: '/',
    maxAge: tokens.accessExpiresIn,
  });

  cookieStore.set(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure: useSecureCookies,
    sameSite: 'lax',
    path: '/',
    maxAge: tokens.refreshExpiresIn,
  });
}

/**
 * getAccessToken — خواندن access token برای استفاده در Server Component
 */
export async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_COOKIE)?.value ?? null;
}

/**
 * getRefreshToken — خواندن refresh token (فقط برای refresh کردن)
 */
export async function getRefreshToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_COOKIE)?.value ?? null;
}

/**
 * clearAuthCookies — حذف کوکی‌ها (logout)
 */
export async function clearAuthCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_COOKIE);
  cookieStore.delete(REFRESH_COOKIE);
}

/**
 * tokenName ها — برای middleware که نمی‌تواند helper استفاده کند
 */
export const COOKIE_NAMES = {
  access: ACCESS_COOKIE,
  refresh: REFRESH_COOKIE,
} as const;
