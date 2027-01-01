'use client';

/**
 * دانلود احرازشده‌ی خروجی Excel گزارش‌ها.
 *
 * قبلاً آدرس /api/v1/... مستقیم با window.open باز می‌شد؛ نه هدر
 * Authorization می‌رفت نه X-Tenant-ID و بک‌اند ۴۰۱ می‌داد. توکن در کوکی
 * httpOnly است و جاوااسکریپت به آن دسترسی ندارد، پس مثل دانلود بکاپ و
 * پیوست فاکتور، درخواست از route handler خودِ فرانت
 * (/api/reports/xlsx) می‌گذرد که سمت سرور توکن را از کوکی می‌خواند و با
 * هدرهای Authorization و X-Tenant-ID به بک‌اند می‌زند؛ اینجا فقط fetch
 * هم‌مبدأ و ذخیره‌ی فایل انجام می‌شود.
 *
 * ورودی همان آدرسی است که سازنده‌های xlsxUrl می‌سازند
 * (/api/v1/<مسیر گزارش>?...&format=xlsx).
 */
export async function downloadReportXlsx(url: string, tenantId: string): Promise<void> {
  const prefix = '/api/v1/';
  if (!url.startsWith(prefix)) {
    throw new Error('آدرس خروجی اکسل نامعتبر است');
  }
  const backendPath = `/${url.slice(prefix.length)}`;
  const res = await fetch(
    `/api/reports/xlsx?tenantId=${encodeURIComponent(tenantId)}&path=${encodeURIComponent(backendPath)}`,
    { credentials: 'same-origin' },
  );
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || `دریافت خروجی اکسل ناموفق بود (${res.status})`);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filenameFromDisposition(res.headers.get('content-disposition')) ?? 'report.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

export function filenameFromDisposition(disposition: string | null): string | null {
  if (!disposition) return null;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1].trim());
    } catch {
      return utf8[1].trim();
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1].trim() : null;
}
