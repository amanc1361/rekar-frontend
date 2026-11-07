import { RETAIL_AREAS } from '@/features/retail/access';

// نقشه‌ی مشترک «بخش ← پیشوند مجوزها» برای منوی کناری و نگهبان صفحه‌ها (هم‌سو با Backend):
// کاربر بخشی را می‌بیند که دست‌کم یک مجوز با یکی از این پیشوندها داشته باشد؛ مالک همه را می‌بیند.

export const MODULE_PERM_PREFIXES: Record<string, string[]> = {
  ACC: ['acc:'],
  INV: ['inv:'],
  SAL: ['store:party', 'store:sale', 'store:purchase', 'store:proforma', 'store:service', 'store:profit', 'store:sales_report',
    'store:purchase_report', 'store:party_report', 'store:customer_analytics', 'sales:', 'sal:'],
  TREASURY: ['treasury:'],
  MOADIAN: ['moadian:', 'tax:'],
  PRD: ['prd:'],
  PAY: ['pay:'],
  FA: ['fa:'],
  TICKET: ['ticketing:'],
  SHOP: ['store:order', 'store:storefront', 'store:payment_gateway'],
  STOREFRONT: ['store:pos', 'store:cashier', 'store:session', 'store:credit'],
  NOTIF: ['notif:'],
};

export type Access = { permissions: Set<string>; isOwner: boolean };

/** دسترسی به یک ماژول: مالک، یا دست‌کم یک مجوز با پیشوند ماژول */
export function hasModuleAccess(a: Access | null, moduleCode: string): boolean {
  if (!a) return false;
  if (a.isOwner) return true;
  if (moduleCode === 'RETAIL') {
    return a.permissions.has('*') || Object.values(RETAIL_AREAS).some((area) =>
      area.permissions.some((permission) => a.permissions.has(permission)));
  }
  const prefixes = MODULE_PERM_PREFIXES[moduleCode];
  if (!prefixes) return true;
  for (const p of a.permissions) if (prefixes.some((x) => p.startsWith(x))) return true;
  return false;
}

/** دست‌کم یکی از مجوزهای «a|b» (مالک همیشه) */
export function hasAnyPerm(a: Access | null, perm?: string): boolean {
  if (!perm) return true;
  if (!a) return false;
  return a.isOwner || perm.split('|').some((p) => a.permissions.has(p));
}

/** خرید/تمدید اشتراک و دیدن ماژول‌های خریداری‌نشده: مالک یا دارنده‌ی مجوز خرید */
export function canBuySubscription(a: Access | null): boolean {
  return !!a && (a.isOwner || a.permissions.has('subscription:buy'));
}
