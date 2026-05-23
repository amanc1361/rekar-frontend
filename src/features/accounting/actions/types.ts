/**
 * تایپ‌ها و constant‌های مرتبط با Server Action ها
 * این فایل بدون 'use server' است چون server-action files فقط
 * می‌توانند async function export کنند
 */

export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
};

export const initialFormState: FormState = { ok: false };
