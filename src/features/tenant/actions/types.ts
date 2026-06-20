/**
 * تایپ‌ها و constant های مرتبط با Server Action ها — جدا از خود action ها
 * چون فایل‌های "use server" فقط می‌توانند async function export کنند
 */

export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
};

export const initialFormState: FormState = { ok: false };
