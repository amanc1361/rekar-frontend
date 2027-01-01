/**
 * حالت نشست پشتیبانی (فاز ۲).
 * پیش‌فرض فقط‌خواندنی است؛ حالت نوشتنی باید آگاهانه انتخاب شود و
 * اعمال واقعی هر دو حالت بر عهده‌ی بک‌اند است، نه پنهان‌کردن دکمه‌ها.
 */
export type SupportMode = 'read_only' | 'write';

export const SUPPORT_MODE_LABEL_FA: Record<SupportMode, string> = {
  read_only: 'فقط‌خواندنی',
  write: 'نوشتنی',
};

export function isSupportMode(value: unknown): value is SupportMode {
  return value === 'read_only' || value === 'write';
}
