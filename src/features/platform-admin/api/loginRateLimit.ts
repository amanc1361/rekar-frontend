/**
 * پیام فارسی محدودیت تلاش ورود ادمین پلتفرم (پاسخ ۴۲۹ بک‌اند).
 * Retry-After می‌تواند ثانیه یا تاریخ HTTP باشد؛ دقیقه‌ها رو به بالا
 * گرد می‌شوند تا کاربر زودتر از موعد دوباره تلاش نکند.
 */
export function adminLoginRateLimitMessage(
  retryAfter: string | null,
  now: number = Date.now(),
): string {
  const seconds = retryAfterSeconds(retryAfter, now);
  if (seconds === null) {
    return 'تلاش‌های ورود زیاد شده؛ چند دقیقه دیگر دوباره تلاش کنید';
  }
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `تلاش‌های ورود زیاد شده؛ ${minutes.toLocaleString('fa-IR')} دقیقه دیگر دوباره تلاش کنید`;
}

function retryAfterSeconds(retryAfter: string | null, now: number): number | null {
  if (!retryAfter) return null;
  const trimmed = retryAfter.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const at = Date.parse(trimmed);
  if (Number.isNaN(at)) return null;
  return Math.max(0, Math.ceil((at - now) / 1000));
}
