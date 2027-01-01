'use server';

import { TERMS_VERSION } from '@/constants/terms';

/**
 * Auth Server Actions
 *
 * این Action ها توسط فرم‌های Client Component با useActionState فراخوانی می‌شوند.
 * مسئولیت‌ها:
 *   1. پارس و اعتبارسنجی FormData
 *   2. صدا زدن API
 *   3. ست/پاک کردن کوکی httpOnly در صورت لزوم
 *   4. redirect یا برگرداندن error/success
 */

import { cookies } from 'next/headers';
import { stopSupportAction } from '@/features/platform-admin/support/actions';
import { redirect } from 'next/navigation';
import { ApiError, getErrorMessage } from '@/lib/api';
import { setAuthCookies, clearAuthCookies, getAccessToken } from '@/lib/auth/cookies';
import {
  registerApi, verifyOTPApi, resendOTPApi, loginApi, logoutApi,
  forgotPasswordApi, verifyResetOTPApi, resetPasswordApi,
  changePasswordApi, updateProfileApi, uploadAvatarApi,
} from '../api';
import {
  registerSchema, loginSchema, verifyOTPSchema,
  forgotPasswordSchema, resetPasswordSchema,
} from '../validation';
import type { AuthResponse, User } from '@/types/api';
import type { ActionResult } from '../types';
import type { FormState } from "./types";


/** کمکی — تبدیل خطا به FormState */
function errorToFormState(e: unknown, values?: Record<string, string>): FormState {
  // قفل موقت/محدودیت تلاش: مدت انتظار به فرم می‌رسد تا شمارش معکوس نشان دهد؛
  // اگر بک‌اند این فیلدها را ندهد، فقط پیام فارسی نمایش داده می‌شود.
  const rateLimit =
    e instanceof ApiError && e.isRateLimited
      ? {
          code: e.code,
          retryAfterSeconds: e.retryAfterSeconds,
          lockedUntil: e.lockedUntil,
          attemptsRemaining: e.attemptsRemaining,
        }
      : {};
  if (e instanceof ApiError && e.isValidation) {
    const fieldErrors = e.details ?? {};
    return {
      ok: false,
      message: getErrorMessage(e),
      fieldErrors,
      data: { ...rateLimit, ...(values ? { values: keepValidValues(values, fieldErrors) } : {}) },
    };
  }
  return {
    ok: false,
    message: getErrorMessage(e),
    data: { ...rateLimit, ...(values ? { values: withoutPassword(values) } : {}) },
  };
}

/** کمکی — تبدیل خطای Zod به FormState */
function zodErrorToFormState(error: import('zod').ZodError, values?: Record<string, string>): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (path && !fieldErrors[path]) {
      fieldErrors[path] = issue.message;
    }
  }
  return {
    ok: false,
    message: 'لطفاً موارد قرمز را اصلاح کنید',
    fieldErrors,
    data: values ? { values: keepValidValues(values, fieldErrors) } : undefined,
  };
}

function keepValidValues(values: Record<string, string>, fieldErrors: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      // رمز عبور هرگز در پاسخ اکشن به کلاینت برگردانده نمی‌شود
      key === 'password' || fieldErrors[key] ? '' : value,
    ])
  );
}

function withoutPassword(values?: Record<string, string>) {
  return values ? keepValidValues(values, {}) : undefined;
}

// ── Register ───────────────────────────────────────────────────────

export async function registerAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const rawValues = {
    full_name: String(formData.get('full_name') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  };
  if (formData.get('accepted_terms') !== TERMS_VERSION) {
    return { ok: false, message: 'برای ادامه، شرایط استفاده را بپذیرید.', fieldErrors: { accepted_terms: 'پذیرش شرایط استفاده الزامی است.' }, data: { values: withoutPassword(rawValues) } };
  }
  const parsed = registerSchema.safeParse({
    full_name: rawValues.full_name,
    phone: rawValues.phone,
    email: rawValues.email || undefined,
    password: rawValues.password,
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error, rawValues);

  try {
    const out = await registerApi(parsed.data);
    // رمز ثبت‌نام در بک‌اند ذخیره نمی‌شود؛ فقط پس از تأیید شماره ثبت می‌شود.
    // تا مرحله تأیید در کوکی httpOnly کوتاه‌عمر می‌ماند و بعد پاک می‌شود.
    (await cookies()).set(
      'rekar_pending_registration',
      JSON.stringify({ phone: out.phone, password: parsed.data.password }),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 15 * 60,
      },
    );
    return {
      ok: true,
      message: 'کد تایید به شماره موبایل شما ارسال شد؛ ثبت‌نام فقط پس از تأیید شماره کامل می‌شود',
      data: { phone: out.phone, expiresIn: out.expires_in },
    };
  } catch (e) {
    return errorToFormState(e, rawValues);
  }
}

// ── Verify OTP (registration) ─────────────────────────────────────

export async function verifyOTPAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = verifyOTPSchema.safeParse({
    phone: formData.get('phone'),
    code: formData.get('code'),
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  // رمز انتخاب‌شده در فرم ثبت‌نام از کوکی httpOnly خوانده و همراه تأیید
  // شماره فرستاده می‌شود تا بک‌اند آن را فقط برای مالک شماره ثبت کند.
  const cookieStore = await cookies();
  let pendingPassword: string | undefined;
  try {
    const pending = JSON.parse(cookieStore.get('rekar_pending_registration')?.value ?? 'null') as
      | { phone?: string; password?: string }
      | null;
    if (pending && pending.phone === parsed.data.phone && pending.password) {
      pendingPassword = pending.password;
    }
  } catch {
    pendingPassword = undefined;
  }

  let result: AuthResponse;
  try {
    result = await verifyOTPApi({ ...parsed.data, password: pendingPassword });
  } catch (e) {
    return errorToFormState(e);
  }
  cookieStore.delete('rekar_pending_registration');

  // ست کوکی httpOnly
  await setAuthCookies({
    accessToken: result.tokens.access_token,
    refreshToken: result.tokens.refresh_token,
    accessExpiresIn: result.tokens.access_expires_in,
    refreshExpiresIn: result.tokens.refresh_expires_in,
  });

  // redirect به پیشخوان — خارج از try
  redirect('/dashboard');
}

// ── Resend OTP ────────────────────────────────────────────────────

export async function resendOTPAction(phone: string): Promise<ActionResult<{ expiresIn: number }>> {
  try {
    const out = await resendOTPApi(phone);
    return { status: 'success', data: { expiresIn: out.expires_in } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Login ─────────────────────────────────────────────────────────

export async function loginAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    phone: formData.get('phone'),
    password: formData.get('password'),
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  let result: AuthResponse;
  try {
    result = await loginApi(parsed.data);
  } catch (e) {
    // کاربر verify نشده — هدایت به صفحه verify
    if (e instanceof ApiError && e.needsPhoneVerification) {
      return {
        ok: false,
        message: 'موبایل تایید نشده — به صفحه تایید هدایت می‌شوید',
        data: { redirectTo: `/verify-otp?phone=${encodeURIComponent(parsed.data.phone)}&from=login` },
      };
    }
    return errorToFormState(e);
  }

  await setAuthCookies({
    accessToken: result.tokens.access_token,
    refreshToken: result.tokens.refresh_token,
    accessExpiresIn: result.tokens.access_expires_in,
    refreshExpiresIn: result.tokens.refresh_expires_in,
  });

  redirect('/dashboard');
}

// ── Logout ────────────────────────────────────────────────────────

export async function logoutAction(): Promise<void> {
  if((await cookies()).has('rekar_support')) return stopSupportAction();
  const accessToken = await getAccessToken();
  if (accessToken) {
    try {
      await logoutApi(accessToken);
    } catch {
      // حتی اگر backend خطا داد، cookie را پاک می‌کنیم
    }
  }
  await clearAuthCookies();
  redirect('/login');
}

// ── Forgot Password ──────────────────────────────────────────────

export async function forgotPasswordAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = forgotPasswordSchema.safeParse({ phone: formData.get('phone') });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  try {
    await forgotPasswordApi(parsed.data.phone);
    return {
      ok: true,
      message: 'اگر شماره ثبت شده باشد، کد تایید ارسال می‌شود',
      data: { phone: parsed.data.phone },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

// ── Verify Reset OTP ─────────────────────────────────────────────

export async function verifyResetOTPAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = verifyOTPSchema.safeParse({
    phone: formData.get('phone'),
    code: formData.get('code'),
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  try {
    const out = await verifyResetOTPApi(parsed.data);
    return {
      ok: true,
      data: {
        resetToken: out.reset_token,
        expiresIn: out.expires_in,
      },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

// ── Reset Password ───────────────────────────────────────────────

export async function resetPasswordAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    reset_token: formData.get('reset_token'),
    new_password: formData.get('new_password'),
    confirm_password: formData.get('confirm_password'),
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  try {
    await resetPasswordApi({
      reset_token: parsed.data.reset_token,
      new_password: parsed.data.new_password,
    });
  } catch (e) {
    return errorToFormState(e);
  }

  redirect('/login?reset=success');
}

// ─── Profile ─────────────────────────────────────────────────────

export async function updateProfileAction(
  input: { full_name?: string; email?: string }
): Promise<ActionResult<User>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateProfileApi(accessToken, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function uploadAvatarAction(
  formData: FormData
): Promise<ActionResult<User>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };

  const file = formData.get('avatar') as File | null;
  if (!file || !(file instanceof File) || file.size === 0) {
    return { status: 'error', message: 'فایل آواتار الزامی است' };
  }
  try {
    const data = await uploadAvatarApi(accessToken, file);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function changePasswordAction(
  input: { current_password: string; new_password: string }
): Promise<ActionResult<{ requiresRelogin: boolean; sessionsRevoked: number | null }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const out = await changePasswordApi(accessToken, {
      old_password: input.current_password,
      new_password: input.new_password,
    });
    // قرارداد اختیاری فاز ۲: بک‌اند نشست‌های دیگر را باطل می‌کند و اگر نشست
    // فعلی هم باطل شده باشد requires_relogin می‌فرستد. پاسخ فعلی بدون این
    // فیلدها یعنی رفتار قبلی و کاربر در همین نشست می‌ماند.
    const requiresRelogin = out?.requires_relogin === true;
    if (requiresRelogin) await clearAuthCookies();
    return {
      status: 'success',
      data: {
        requiresRelogin,
        sessionsRevoked:
          typeof out?.sessions_revoked === 'number' ? out.sessions_revoked : null,
      },
    };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
