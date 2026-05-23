/**
 * نرمال‌سازی شماره موبایل ایرانی به فرمت 09xxxxxxxxx
 * این تابع باید با backend هماهنگ باشد
 */

import { toEn } from './format';

/** نرمال — حذف فاصله، +98، 0098، 98، تبدیل اعداد فارسی */
export function normalizePhone(input: string): string {
  let phone = toEn(input.trim()).replace(/[\s-]/g, '');

  if (phone.startsWith('+98')) phone = '0' + phone.slice(3);
  else if (phone.startsWith('0098')) phone = '0' + phone.slice(4);
  else if (phone.startsWith('98') && phone.length === 12) phone = '0' + phone.slice(2);
  else if (phone.startsWith('9') && phone.length === 10) phone = '0' + phone;

  return phone;
}

/** آیا شماره معتبر ایرانی است */
export function isValidIranMobile(phone: string): boolean {
  const normalized = normalizePhone(phone);
  return /^09\d{9}$/.test(normalized);
}
