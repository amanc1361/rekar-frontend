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
  CSH: 'صندوق',
};

export const ACTION_LABELS: Record<string, string> = {
  create: 'ساخت',
  read: 'مشاهده',
  update: 'ویرایش',
  delete: 'حذف',
  approve: 'تأیید',
  view: 'نمایش',
  export: 'خروجی',
  calculate: 'محاسبه',
  reconcile: 'مغایرت‌گیری',
};

export const RESOURCE_LABELS: Record<string, string> = {
  account: 'سرفصل',
  journal: 'سند',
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
  return `${action} ${resource}`;
}
