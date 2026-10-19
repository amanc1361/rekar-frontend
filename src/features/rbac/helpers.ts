/**
 * Helpers for RBAC display labels
 */
import type { Permission, Role } from '@/types/api';

export const MODULE_LABELS: Record<string, string> = {
  ACC: 'حسابداری',
  INV: 'انبار',
  SAL: 'فروش',
  PRD: 'تولید',
  PAY: 'حقوق و دستمزد',
  TICKET: 'پشتیبانی و تیکت',
};

Object.assign(MODULE_LABELS, {
  acc: 'حسابداری',
  accounting: 'حسابداری',
  inv: 'انبار',
  inventory: 'انبار',
  sal: 'فروش',
  sales: 'فروش',
  purchase: 'خرید',
  purchases: 'خرید',
  treasury: 'خزانه‌داری',
  csh: 'خزانه‌داری',
  cash: 'خزانه‌داری',
  pay: 'حقوق و دستمزد',
  payroll: 'حقوق و دستمزد',
  fa: 'دارایی ثابت',
  fixed_assets: 'دارایی ثابت',
  fixedAssets: 'دارایی ثابت',
  moadian: 'مودیان',
  ticketing: 'پشتیبانی و تیکت',
  backup: 'پشتیبان‌گیری',
  notif: 'اعلان‌ها',
  notification: 'اعلان‌ها',
  notifications: 'اعلان‌ها',
  subscription: 'اشتراک',
  tenant: 'شرکت',
  user: 'کاربر',
  admin: 'مدیریت',
  rbac: 'دسترسی',
} satisfies Record<string, string>);

export const ACTION_LABELS: Record<string, string> = {
  create: 'ساخت',
  read: 'مشاهده',
  update: 'ویرایش',
  delete: 'حذف',
  post: 'دائم‌سازی',
  approve: 'تأیید',
  view: 'نمایش',
  export: 'خروجی',
  calculate: 'محاسبه',
  reconcile: 'مغایرت‌گیری',
  open_next: 'صدور سند افتتاحیه',
  transfer_pl: 'انتقال سود و زیان',
  reply: 'پاسخ',
  assign: 'تخصیص و ارجاع',
  close: 'حل و بستن',
  manage: 'مدیریت کامل',
};

export const RESOURCE_LABELS: Record<string, string> = {
  ticket: 'تیکت',
  settings: 'تنظیمات',
  account: 'سرفصل',
  journal: 'سند',
  fiscal_year: 'دوره مالی',
  report: 'گزارش',
  product: 'کالا',
  receipt: 'رسید',
  issue: 'حواله',
  customer: 'مشتری',
  invoice: 'فاکتور',
  bom: 'BOM',
  order: 'سفارش',
  employee: 'پرسنل',
  payroll: 'حقوق',
  payment: 'پرداخت',
  bank: 'بانک',
};

export const SYSTEM_ROLE_LABELS: Record<string, string> = {
  owner: 'مالک',
  admin: 'مدیر',
  accountant: 'حسابدار',
  viewer: 'مشاهده‌گر',
  member: 'عضو',
  warehouse_keeper: 'انباردار',
  seller: 'فروشنده',
  cashier: 'صندوق‌دار',
};

/**
 * نمایش پارسی نقش — اگر سیستمی است، از label پارسی استفاده می‌کند
 */
export function getRoleDisplayName(role: Role): string {
  if (role.is_system) {
    return SYSTEM_ROLE_LABELS[role.name] ?? role.name;
  }
  return role.name;
}

/**
 * گروه‌بندی permissions بر اساس module
 */
export function groupPermissionsByModule(
  permissions: Permission[]
): Record<string, Permission[]> {
  const result: Record<string, Permission[]> = {};
  for (const p of permissions) {
    if (!result[p.module_code]) result[p.module_code] = [];
    result[p.module_code].push(p);
  }
  return result;
}

/**
 * نمایش پارسی یک permission
 */
export function permissionDisplay(p: Permission): string {
  const action = ACTION_LABELS[p.action] ?? p.action;
  const resource = RESOURCE_LABELS[p.resource] ?? p.resource;
  if ((action === p.action || resource === p.resource) && p.description?.trim()) {
    return p.description;
  }
  return `${action} ${resource}`;
}
