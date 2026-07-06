// برچسب‌های فارسی برای نوع عملیات و موجودیت

export const ACTION_LABELS: Record<string, string> = {
  create: 'ایجاد',
  update: 'ویرایش',
  delete: 'حذف',
  confirm: 'تأیید',
  void: 'ابطال',
  post: 'دائم‌سازی',
  cancel: 'لغو',
  login: 'ورود',
};

export const ENTITY_LABELS: Record<string, string> = {
  invoice: 'فاکتور فروش',
  sales: 'سند فروش',
  purchase_invoice: 'فاکتور خرید',
  purchase: 'سند خرید',
  product: 'کالا',
  inventory_document: 'سند انبار',
  warehouse: 'انبار',
  inventory: 'موجودی',
  customer: 'مشتری',
  supplier: 'تأمین‌کننده',
  receipt: 'دریافت',
  payment: 'پرداخت',
  transfer: 'انتقال وجه',
  cheque: 'چک',
  treasury: 'خزانه',
  journal: 'سند حسابداری',
  accounting: 'حسابداری',
  payroll: 'حقوق و دستمزد',
  fixed_asset: 'دارایی ثابت',
  pos: 'صندوق فروش',
  storefront: 'فروشگاه',
  user: 'کاربر',
  settings: 'تنظیمات',
};

// رنگ نشان برای هر نوع عملیات
export const ACTION_COLORS: Record<string, string> = {
  create: 'var(--brand-success)',
  update: 'var(--color-brand-500)',
  delete: 'var(--brand-danger)',
  void: 'var(--brand-danger)',
  cancel: 'var(--brand-warning)',
  confirm: 'var(--brand-success)',
  post: 'var(--color-brand-500)',
};

export function actionLabel(code: string): string {
  return ACTION_LABELS[code] ?? code;
}

export function entityLabel(code: string): string {
  return ENTITY_LABELS[code] ?? code;
}

export function actionColor(code: string): string {
  return ACTION_COLORS[code] ?? 'var(--text-tertiary)';
}
