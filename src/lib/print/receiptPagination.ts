/**
 * صفحه‌بندی رسید/فیش پرداخت/دریافت برای چاپ
 *
 * رسیدها معمولاً یک‌صفحه‌ای هستند چون فقط یک تراکنش هستند، ولی برای تراکنش‌های
 * با شرح بسیار طولانی یا چند ضمیمه ممکن است چندصفحه شوند. این paginator صرفاً
 * تک‌صفحه‌ای خروجی می‌دهد ولی Grid layout را برای ثابت ماندن امضاها استفاده می‌کند.
 *
 * تفاوت مهم: رسیدها line-based نیستند. فقط یک رکورد دارند. پس فقط ساختار صفحه استفاده می‌شود.
 */
export type ReceiptPage = {
  isFirst: true;
  isLast: true;
};

export function buildReceiptPage(): ReceiptPage[] {
  return [{ isFirst: true, isLast: true }];
}
