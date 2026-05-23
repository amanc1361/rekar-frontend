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

export async function changePasswordApi(
  accessToken: string,
  input: { old_password: string; new_password: string }
): Promise<void> {
  return apiFetch<void>('/auth/change-password', {
    method: 'PUT',
    accessToken,
    body: input,
  });
}
