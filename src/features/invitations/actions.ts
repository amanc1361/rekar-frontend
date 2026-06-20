'use server';

import { cookies } from 'next/headers';

/**
 * Invitation API
 * - GET /auth/invitations/{token}   → اطلاعات پیش‌نمایش
 * - POST /auth/invitations/{token}/accept → ساخت حساب و خودکار ورود
 */

const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_LOCAL_URL ||
  'http://localhost:8080/api/v1';

const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';

// ─── Types ──────────────────────────────────────────────────────────

export type InvitationInfo =
  | {
      kind: 'valid';
      phoneMasked: string;
      emailMasked: string;
      fullName: string;
      hasPhone: boolean;
      hasEmail: boolean;
      expiresAt: string;
    }
  | { kind: 'expired' }
  | { kind: 'used' }
  | { kind: 'revoked' }
  | { kind: 'error'; message: string };

type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

// ─── GET invitation info ────────────────────────────────────────────

export async function getInvitationInfo(token: string): Promise<InvitationInfo> {
  if (!token) return { kind: 'error', message: 'توکن نامعتبر است' };
  try {
    const res = await fetch(`${API_URL}/auth/invitations/${encodeURIComponent(token)}`, {
      cache: 'no-store',
    });
    const text = await res.text();
    let data: {
      success?: boolean;
      data?: {
        phone_masked?: string;
        email_masked?: string;
        full_name?: string;
        has_phone?: boolean;
        has_email?: boolean;
        expires_at?: string;
      };
      error?: { code?: string; message?: string };
    } = {};
    try {
      data = JSON.parse(text);
    } catch {
      return { kind: 'error', message: 'پاسخ سرور نامعتبر بود' };
    }
    if (!res.ok || !data.success) {
      const code = data.error?.code ?? '';
      if (code === 'INVITATION_EXPIRED') return { kind: 'expired' };
      if (code === 'INVITATION_USED') return { kind: 'used' };
      if (code === 'INVITATION_REVOKED') return { kind: 'revoked' };
      return { kind: 'error', message: data.error?.message ?? 'دعوت‌نامه یافت نشد' };
    }
    return {
      kind: 'valid',
      phoneMasked: data.data?.phone_masked ?? '',
      emailMasked: data.data?.email_masked ?? '',
      fullName: data.data?.full_name ?? '',
      hasPhone: data.data?.has_phone ?? false,
      hasEmail: data.data?.has_email ?? false,
      expiresAt: data.data?.expires_at ?? '',
    };
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : 'خطای ارتباطی' };
  }
}

// ─── Accept invitation ──────────────────────────────────────────────

export async function acceptInvitationAction(input: {
  token: string;
  password: string;
  full_name: string;
}): Promise<ActionResult<{ tenant_id: string }>> {
  try {
    const res = await fetch(
      `${API_URL}/auth/invitations/${encodeURIComponent(input.token)}/accept`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: input.password,
          full_name: input.full_name,
        }),
        cache: 'no-store',
      },
    );
    const text = await res.text();
    let data: {
      success?: boolean;
      data?: {
        access_token?: string;
        refresh_token?: string;
        tenant_id?: string;
        user_id?: string;
      };
      error?: { message?: string };
    } = {};
    try {
      data = JSON.parse(text);
    } catch {
      return { status: 'error', message: 'پاسخ سرور نامعتبر بود' };
    }
    if (!res.ok || !data.success) {
      return {
        status: 'error',
        message: data.error?.message ?? `خطا در ساخت حساب (${res.status})`,
      };
    }

    // ست cookie های login برای auto-login
    const accessToken = data.data?.access_token;
    const refreshToken = data.data?.refresh_token;
    if (accessToken && refreshToken) {
      const c = await cookies();
      c.set(ACCESS_COOKIE, accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60, // 1h
      });
      c.set(REFRESH_COOKIE, refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 30d
      });
    }

    return {
      status: 'success',
      data: { tenant_id: data.data?.tenant_id ?? '' },
    };
  } catch (e) {
    return {
      status: 'error',
      message: e instanceof Error ? e.message : 'خطای ارتباطی',
    };
  }
}
