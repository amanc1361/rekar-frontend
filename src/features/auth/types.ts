/**
 * تایپ‌های مخصوص feature auth
 * تایپ‌های global در src/types/api.ts هستند.
 */

/** نتیجه یک Server Action — یا success با data یا error با message */
export type ActionResult<T = unknown> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string; fieldErrors?: Record<string, string> };

/** برای حالت‌هایی که هنوز اجرا نشده — مثل initialState */
export type ActionState<T = unknown> = ActionResult<T> | { status: 'idle' };
