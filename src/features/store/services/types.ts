/** خدمت (ماژول فروشگاه) — داده‌ی پایه‌ی غیرانبارداری؛ مطابق API backend */

export type Service = {
  id: string;
  code: string;
  description: string;
  /** فی پیش‌فرض؛ در خرید/فروش قابل تغییر */
  unit_price: string;
  /** واحد شمارش (متن آزاد) */
  unit: string;
  is_active: boolean;
  created_at: string;
};

export type ServiceInput = {
  /** پیشنهاد خودکار (بیشترین کد + ۱)، قابل ویرایش؛ خالی = خودکار در سرور */
  code: string;
  description: string;
  unit_price: string;
  unit: string;
  is_active: boolean;
};

export type ServiceStatusFilter = '' | 'active' | 'inactive';
