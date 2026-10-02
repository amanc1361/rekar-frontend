/** خدمت (ماژول فروشگاه) — داده‌ی پایه‌ی غیرانبارداری؛ مطابق API backend */

export type CodeMode = 'auto' | 'manual';

export type Service = {
  id: string;
  code: string;
  code_mode: CodeMode;
  description: string;
  /** فی پیش‌فرض؛ در خرید/فروش قابل تغییر */
  unit_price: string;
  unit_id: string;
  unit_name: string;
  is_active: boolean;
  created_at: string;
};

export type ServiceInput = {
  code_mode: CodeMode;
  /** فقط در حالت دستی */
  code: string;
  description: string;
  unit_price: string;
  unit_id: string;
  is_active: boolean;
};

export type ServiceUnit = { id: string; name: string };

export type ServiceStatusFilter = '' | 'active' | 'inactive';
