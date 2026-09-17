/**
 * فرمت‌کننده‌های مشترک — تاریخ، شماره موبایل، اعداد
 */

/** فرمت تاریخ به فارسی — مثل: ۱۴۰۲/۱۲/۱۰ */
export function formatDate(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** فرمت تاریخ + ساعت */
export function formatDateTime(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** فاصله نسبی — "۲ دقیقه پیش" */
export function formatRelative(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  const diffMs = Date.now() - date.getTime();
  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'همین الان';
  if (minutes < 60) return `${toFa(minutes)} دقیقه پیش`;
  if (hours < 24) return `${toFa(hours)} ساعت پیش`;
  if (days < 30) return `${toFa(days)} روز پیش`;
  return formatDate(date);
}

/** تبدیل اعداد لاتین به فارسی */
export function toFa(input: number | string): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

/** فرمت موبایل — 09xxxxxxxxx → 0912 345 6789 */
export function formatPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length !== 11) return phone;
  return toFa(`${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`);
}

/** عدد با جداکننده هزارگان فارسی */
export function formatNumber(n: number | string): string {
  return new Intl.NumberFormat('fa-IR').format(Number(n));
}

/** تبدیل اعداد فارسی به لاتین — برای ارسال به backend */
export function toEn(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

/**
 * formatBalance — نمایش مانده به سبک حسابداری: مبلغ مطلق + تشخیص «بد» / «بس».
 * مثبت = بدهکار، منفی = بستانکار، صفر = «—».
 *   formatBalance(70000)  → "۷۰٬۰۰۰ بد"
 *   formatBalance(-30000) → "۳۰٬۰۰۰ بس"
 * برای چاپ سیاه‌سفید هم خوانا است (بر خلاف رنگ یا علامت منفی).
 */
export function formatBalance(n: number | string, opts: { long?: boolean } = {}): string {
  const v = typeof n === 'string' ? Number(n) : n;
  if (!isFinite(v) || v === 0) return '—';
  const side = v > 0 ? (opts.long ? 'بدهکار' : 'بد') : (opts.long ? 'بستانکار' : 'بس');
  return `${formatNumber(Math.abs(v))} ${side}`;
}
