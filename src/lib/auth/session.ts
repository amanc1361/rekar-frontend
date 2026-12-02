/**
 * Session helpers — برای Server Components و Server Actions
 *
 * getCurrentUser() کاربر فعلی را با access token می‌گیرد.
 * اگر access expired باشد، به صورت خودکار با refresh تازه می‌کند.
 */

import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch, apiFetchWithMeta } from "@/lib/api/client";
import type { PaginationMeta } from "@/lib/api/types";
import { ApiError } from "@/lib/api/errors";
import {
  getAccessToken,
  getRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  type Tokens,
} from "./cookies";
import type { User } from "@/types/api";

type AuthResponseData = {
  user: User;
  tokens: {
    access_token: string;
    refresh_token: string;
    access_expires_in: number;
    refresh_expires_in: number;
    token_type: string;
  };
};

/**
 * getCurrentUser — کاربر فعلی را برمی‌گرداند یا null
 *
 * این تابع را در Server Component بالای هر صفحه protected استفاده می‌کنیم
 * تا اطلاعات کاربر را داشته باشیم.
 */
export async function getCurrentUser(): Promise<User | null> {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  try {
    return await apiFetch<User>("/auth/me", { accessToken });
  } catch (e) {
    if (e instanceof ApiError && e.isUnauthenticated) {
      // تلاش برای refresh
      const refreshed = await tryRefresh();
      if (!refreshed) return null;

      try {
        return await apiFetch<User>("/auth/me", {
          accessToken: refreshed.accessToken,
        });
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * requireUser — اگر کاربر لاگین نیست، redirect به /login
 */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    if((await cookies()).has("rekar_support")) redirect("/support-session");
    redirect("/login");
  }
  return user;
}

/**
 * requireVerifiedUser — کاربر باید verified باشد
 */
export async function requireVerifiedUser(): Promise<User> {
  const user = await requireUser();
  if (!user.is_verified) {
    redirect(
      `/verify-otp?phone=${encodeURIComponent(user.phone)}&from=dashboard`,
    );
  }
  return user;
}

/**
 * tryRefresh — تلاش برای دریافت access token جدید با refresh token
 *
 * در صورت موفقیت، کوکی‌ها تازه می‌شوند و توکن جدید برمی‌گردد.
 * در صورت شکست، کوکی‌ها پاک می‌شوند.
 */
async function tryRefresh(): Promise<Tokens | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    const data = await apiFetch<AuthResponseData>("/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken },
    });

    const tokens: Tokens = {
      accessToken: data.tokens.access_token,
      refreshToken: data.tokens.refresh_token,
      accessExpiresIn: data.tokens.access_expires_in,
      refreshExpiresIn: data.tokens.refresh_expires_in,
    };

    await setAuthCookies(tokens);
    return tokens;
  } catch {
    await clearAuthCookies();
    return null;
  }
}

/**
 * apiAuthed — fetch با خودِ access token از کوکی + refresh خودکار
 *
 * این تابع را در Server Component ها برای endpoint های authenticated استفاده می‌کنیم
 */
export async function apiAuthed<T>(
  path: string,
  options: Parameters<typeof apiFetch>[1] = {},
): Promise<T> {
  let accessToken = await getAccessToken();

  if (!accessToken) {
    const refreshed = await tryRefresh();
    if (!refreshed) {
      throw new ApiError("UNAUTHENTICATED", "no valid session", 401);
    }
    accessToken = refreshed.accessToken;
  }

  try {
    return await apiFetch<T>(path, { ...options, accessToken });
  } catch (e) {
    if (e instanceof ApiError && e.isUnauthenticated) {
      const refreshed = await tryRefresh();
      if (refreshed) {
        return await apiFetch<T>(path, {
          ...options,
          accessToken: refreshed.accessToken,
        });
      }
    }
    throw e;
  }
}

/**
 * apiAuthedWithMeta — مثل apiAuthed ولی meta صفحه‌بندی (total/page/per_page) را هم برمی‌گرداند
 */
export async function apiAuthedWithMeta<T>(
  path: string,
  options: Parameters<typeof apiFetchWithMeta>[1] = {},
): Promise<{ data: T; meta?: PaginationMeta }> {
  let accessToken = await getAccessToken();

  if (!accessToken) {
    const refreshed = await tryRefresh();
    if (!refreshed) {
      throw new ApiError("UNAUTHENTICATED", "no valid session", 401);
    }
    accessToken = refreshed.accessToken;
  }

  try {
    return await apiFetchWithMeta<T>(path, { ...options, accessToken });
  } catch (e) {
    if (e instanceof ApiError && e.isUnauthenticated) {
      const refreshed = await tryRefresh();
      if (refreshed) {
        return await apiFetchWithMeta<T>(path, {
          ...options,
          accessToken: refreshed.accessToken,
        });
      }
    }
    throw e;
  }
}

/** Authenticated raw request with the same token refresh as JSON requests. */
export async function apiAuthedRaw(
  path: string,
  tenantId: string,
  init: RequestInit = {},
): Promise<Response> {
  let token = await getAccessToken();
  if (!token) token = (await tryRefresh())?.accessToken ?? null;
  if (!token) throw new ApiError("UNAUTHENTICATED", "ابتدا وارد شوید", 401);
  const request = (accessToken: string) =>
    fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${path}`,
      {
        ...init,
        headers: {
          ...Object.fromEntries(new Headers(init.headers).entries()),
          Authorization: `Bearer ${accessToken}`,
          "X-Tenant-ID": tenantId,
        },
        cache: "no-store",
        signal: init.signal ?? AbortSignal.timeout(60_000),
      },
    );
  let response = await request(token);
  if (response.status === 401) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      await response.body?.cancel();
      response = await request(refreshed.accessToken);
    }
  }
  return response;
}

/** Authenticated private file GET with the same token refresh as JSON requests. */
export async function apiAuthedFile(
  path: string,
  tenantId: string,
): Promise<Response> {
  return apiAuthedRaw(path, tenantId);
}
