import type { AssetStatus, Method, AcquisitionType } from '../types';

type V = 'default' | 'success' | 'warning' | 'danger' | 'info';

export const STATUS: Record<AssetStatus, { label: string; variant: V }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' },
  cip: { label: 'در جریان تکمیل', variant: 'info' },
  active: { label: 'در حال بهره‌برداری', variant: 'success' },
  fully_depreciated: { label: 'کاملاً مستهلک', variant: 'warning' },
  sold: { label: 'فروخته‌شده', variant: 'default' },
  disposed: { label: 'اسقاط/خارج‌شده', variant: 'danger' },
  inactive: { label: 'غیرفعال', variant: 'default' },
};

export const METHOD: Record<Method, string> = {
  straight_line: 'خط مستقیم',
  declining_balance: 'نزولی',
  none: 'بدون استهلاک',
};

export const ACQUISITION: Record<AcquisitionType, string> = {
  purchase: 'خرید',
  opening: 'افتتاحیه',
  owner_contribution: 'آورده‌ی شریک',
  free: 'تحصیل بلاعوض',
  transfer_in: 'انتقال از بیرون',
  cip: 'دارایی در جریان تکمیل',
  other: 'سایر',
};

export const EVENT: Record<string, string> = {
  acquisition: 'تحصیل', opening: 'افتتاحیه', improvement: 'افزایش بها', cip_cost: 'مخارج در جریان تکمیل',
  capitalization: 'سرمایه‌ای شدن', depreciation: 'استهلاک', revaluation: 'تجدید ارزیابی', impairment: 'کاهش ارزش',
  sale: 'فروش', disposal: 'اسقاط/خروج',
};

export const COUNT_RESULT: Record<string, { label: string; variant: V }> = {
  found: { label: 'یافت‌شده', variant: 'success' },
  missing: { label: 'مفقود', variant: 'danger' },
  moved: { label: 'جابه‌جاشده', variant: 'warning' },
  damaged: { label: 'آسیب‌دیده', variant: 'warning' },
};

export const ATTACHMENT_KIND: Record<string, string> = {
  invoice: 'فاکتور خرید', warranty: 'گارانتی', image: 'تصویر', ownership: 'سند مالکیت', insurance: 'بیمه', other: 'سایر',
};

/** برچسب هر مقدار وضعیت در گزارش‌ها (وضعیت دارایی یا نتیجه‌ی شمارش) */
export function statusLabel(v: string): string {
  return (STATUS as Record<string, { label: string }>)[v]?.label ?? COUNT_RESULT[v]?.label ?? v;
}
