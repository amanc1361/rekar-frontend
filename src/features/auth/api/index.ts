/**
 * Auth API — توابع fetch خام
 *
 * این توابع از Server Actions صدا زده می‌شوند.
 * هیچ‌یک از این توابع به cookie دسترسی ندارند — Server Action مسئول است.
 */
import { apiFetch } from '@/lib/api';
import type {
  AuthResponse,
  RegisterResponse,
  OTPResponse,
  VerifyResetOTPResponse,
  User,
} from '@/types/api';

export async function registerApi(input: {
  phone: string;
  password: string;
  full_name: string;
  email?: string;
}): Promise<RegisterResponse> {
  return apiFetch<RegisterResponse>('/auth/register', {
    method: 'POST',
    body: input,
  });
}

export async function verifyOTPApi(input: {
  phone: string;
  code: string;
  /** رمز فقط هنگام تأیید شماره در بک‌اند ثبت می‌شود (ضد پیش‌تصاحب) */
  password?: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/verify-otp', {
    method: 'POST',
    body: input,
  });
}

export async function resendOTPApi(phone: string): Promise<OTPResponse> {
  return apiFetch<OTPResponse>('/auth/resend-otp', {
    method: 'POST',
    body: { phone },
  });
}

export async function loginApi(input: {
  phone: string;
  password: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: input,
  });
}

export async function logoutApi(accessToken: string): Promise<void> {
  return apiFetch<void>('/auth/logout', {
    method: 'POST',
    accessToken,
  });
}

export async function refreshApi(refreshToken: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/refresh', {
    method: 'POST',
    body: { refresh_token: refreshToken },
  });
}

export async function forgotPasswordApi(phone: string): Promise<OTPResponse> {
  return apiFetch<OTPResponse>('/auth/forgot-password', {
    method: 'POST',
    body: { phone },
  });
}

export async function verifyResetOTPApi(input: {
  phone: string;
  code: string;
}): Promise<VerifyResetOTPResponse> {
  return apiFetch<VerifyResetOTPResponse>('/auth/verify-reset-otp', {
    method: 'POST',
    body: input,
  });
}

export async function resetPasswordApi(input: {
  reset_token: string;
  new_password: string;
}): Promise<void> {
  return apiFetch<void>('/auth/reset-password', {
    method: 'POST',
    body: input,
  });
}

export type ChangePasswordResponse = {
  /** اختیاری از بک‌اند: نشست فعلی هم باطل شده و ورود دوباره لازم است */
  requires_relogin?: boolean;
  /** اختیاری از بک‌اند: تعداد نشست‌های دیگرِ باطل‌شده */
  sessions_revoked?: number;
};

export async function changePasswordApi(
  accessToken: string,
  input: { old_password: string; new_password: string }
): Promise<ChangePasswordResponse | undefined> {
  return apiFetch<ChangePasswordResponse | undefined>('/auth/change-password', {
    method: 'PUT',
    accessToken,
    body: input,
  });
}

// ─── Profile ─────────────────────────────────────────────────────
export async function updateProfileApi(
  accessToken: string,
  input: { full_name?: string; email?: string; avatar_url?: string }
): Promise<User> {
  return apiFetch<User>('/auth/profile', {
    method: 'PUT',
    body: input,
    accessToken,
  });
}

export async function uploadAvatarApi(
  accessToken: string,
  file: File
): Promise<User> {
  const formData = new FormData();
  formData.append('avatar', file);

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  const response = await fetch(`${apiURL}/auth/avatar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });
  if (!response.ok) {
    let msg = 'خطا در آپلود آواتار';
    try {
      const data = await response.json();
      msg = data?.error?.message ?? data?.message ?? msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  const json = await response.json();
  return json.data ?? json;
}
