import 'server-only';
import { readSelectedFiscalYearId } from '@/features/accounting/context/cookie';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';

/**
 * دوره مالی مؤثر را برای صفحات سرور resolve می‌کند.
 *
 * اولویت:
 *   ۱. مقدار صریح از URL (?fy=...) — اگر کاربر دستی فیلتر کرده باشد
 *   ۲. دوره مالی انتخاب‌شده در سوییچر سراسری (cookie rekar_fy_)
 *   ۳. دوره مالی فعال بک‌اند (fallback)
 *
 * این تابع باعث می‌شود تغییر دوره مالی در سوییچر، روی همه‌ی صفحات لیست/گزارش
 * اعمال شود — حتی اگر URL پارامتر fy نداشته باشد.
 */
export async function resolveFiscalYearId(
  tenantId: string,
  urlFy?: string | null,
): Promise<string | undefined> {
  // ۱. اولویت با انتخاب صریح در URL
  if (urlFy && urlFy.trim()) return urlFy;

  // ۲. انتخاب سوییچر سراسری (cookie)
  const cookieFy = await readSelectedFiscalYearId(tenantId);
  if (cookieFy) return cookieFy;

  // ۳. fallback به سال فعال بک‌اند
  const active = await getActiveFiscalYearAction(tenantId);
  if (active.status === 'success' && active.data) return active.data.id;

  return undefined;
}
