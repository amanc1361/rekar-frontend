/**
 * Validation schemas — Zod
 *
 * Same schemas used in client-side instant validation and Server Actions
 */
import { z } from 'zod';
import { isValidIranMobile, normalizePhone } from '@/lib/utils';

export const phoneSchema = z
  .string()
  .min(1, 'شماره موبایل الزامی است')
  .transform(normalizePhone)
  .refine(isValidIranMobile, 'شماره موبایل معتبر نیست (مثال: 09123456789)');

export const passwordSchema = z
  .string()
  .min(8, 'رمز عبور حداقل ۸ کاراکتر باشد')
  .max(72, 'رمز عبور حداکثر ۷۲ کاراکتر');

export const fullNameSchema = z
  .string()
  .min(2, 'نام و نام خانوادگی الزامی است')
  .max(100, 'نام طولانی است');

export const emailOptionalSchema = z
  .string()
  .email('ایمیل معتبر نیست')
  .max(255)
  .optional()
  .or(z.literal('').transform(() => undefined));

export const otpCodeSchema = z
  .string()
  .length(6, 'کد باید ۶ رقم باشد')
  .regex(/^\d{6}$/, 'کد فقط شامل اعداد است');

// ── Form schemas ──────────────────────────────────────────────────

export const registerSchema = z.object({
  full_name: fullNameSchema,
  phone: phoneSchema,
  email: emailOptionalSchema,
  password: passwordSchema,
});

export type RegisterFormData = z.input<typeof registerSchema>;
export type RegisterFormParsed = z.output<typeof registerSchema>;

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'رمز عبور را وارد کنید'),
});

export type LoginFormData = z.input<typeof loginSchema>;
export type LoginFormParsed = z.output<typeof loginSchema>;

export const verifyOTPSchema = z.object({
  phone: phoneSchema,
  code: otpCodeSchema,
});

export type VerifyOTPFormData = z.input<typeof verifyOTPSchema>;

export const forgotPasswordSchema = z.object({
  phone: phoneSchema,
});

export const resetPasswordSchema = z
  .object({
    reset_token: z.string().min(1),
    new_password: passwordSchema,
    confirm_password: passwordSchema,
  })
  .refine((data) => data.new_password === data.confirm_password, {
    path: ['confirm_password'],
    message: 'رمز عبور و تکرار آن یکسان نیست',
  });

export type ResetPasswordFormData = z.input<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    old_password: z.string().min(1, 'رمز فعلی را وارد کنید'),
    new_password: passwordSchema,
    confirm_password: passwordSchema,
  })
  .refine((data) => data.new_password === data.confirm_password, {
    path: ['confirm_password'],
    message: 'رمز عبور و تکرار آن یکسان نیست',
  });
