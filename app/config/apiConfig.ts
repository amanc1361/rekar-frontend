import { absApiUrl } from "@/app/utils/absurl";






/** ساخت URL کامل متناسب با محیط (در absApiUrl) */
export { absApiUrl };

/** مسیر ثابت رفرش توکن */
export const REFRESH_TOKEN_API_PATH = "/auth/refresh-token";


export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "/api/go").replace(/\/+$/, ""); // حذف اسلش انتهایی


// آدرس مستقیم بک‌اند Go برای فراخوانی‌های سمت‌سرور (SSR / NextAuth / proxy).
// نکته مهم: در Node نمی‌توان با URL نسبی fetch زد؛ پس روی سرور همیشه باید مطلق باشد.
// اگر ENV ست نشده باشد، در حالت غیرپروduction به‌صورت پیش‌فرض روی بک‌اند لوکال
// (پورت پیش‌فرض 8080) می‌افتد تا توسعهٔ لوکال بدون تنظیم دستی کار کند.
const DEV_INTERNAL_DEFAULT = "http://127.0.0.1:8080/api/go";

export const INTERNAL_GO_API_URL = (
  process.env.INTERNAL_GO_API_URL ||
  (typeof window === "undefined" && process.env.NODE_ENV !== "production"
    ? DEV_INTERNAL_DEFAULT
    : "")
).replace(/\/+$/, "");
