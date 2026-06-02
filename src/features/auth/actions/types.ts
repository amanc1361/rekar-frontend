/**
 * تایپ‌ها و constant های مرتبط با Server Action ها
 *
 * این فایل intentionally بدون 'use server' است چون فایل‌های Server Action
 * فقط می‌توانند async function export کنند. اشیاء و تایپ‌ها باید جدا باشند.
 */

export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
};

export const initialFormState: FormState = { ok: false };
