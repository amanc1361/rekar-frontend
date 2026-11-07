// نام فارسی ماژول‌های مجوز (کد ماژول مجوز در بک‌اند، بزرگ‌حرف) — مشترک صفحه‌ی عضو و ماتریس دسترسی

export const PERMISSION_MODULES: { code: string; label: string }[] = [
  { code: 'ACC', label: 'حسابداری' },
  { code: 'TREASURY', label: 'خزانه‌داری' },
  { code: 'INV', label: 'انبار' },
  { code: 'SAL', label: 'فروشگاه و فروش' },
  { code: 'SHOP', label: 'فروشگاه آنلاین' },
  { code: 'STOREFRONT', label: 'صندوق فروشگاهی' },
  { code: 'RETAIL', label: 'نسخه فروشگاهی' },
  { code: 'PRD', label: 'تولید' },
  { code: 'PAY', label: 'حقوق و دستمزد' },
  { code: 'FA', label: 'دارایی ثابت' },
  { code: 'MOADIAN', label: 'سامانه مالیاتی' },
  { code: 'TENANT', label: 'شرکت و اعضا' },
  { code: 'SUBSCRIPTION', label: 'اشتراک' },
  { code: 'BACKUP', label: 'پشتیبان‌گیری' },
  { code: 'NOTIF', label: 'اعلان‌ها' },
  { code: 'TICKET', label: 'تیکت' },
];

export function moduleKey(moduleCode: string | null | undefined): string {
  return (moduleCode || 'OTHER').toUpperCase();
}

export function moduleLabel(moduleCode: string | null | undefined): string {
  const k = moduleKey(moduleCode);
  return PERMISSION_MODULES.find((m) => m.code === k)?.label ?? k;
}

export function moduleOrder(moduleCode: string): number {
  const i = PERMISSION_MODULES.findIndex((m) => m.code === moduleKey(moduleCode));
  return i < 0 ? 99 : i;
}

/** اعمال گروهی روی یک ماژول: همه مجاز / همه ممنوع / پیش‌فرض نقش — خروجی: اعطا و محدودیت‌های مستقیم تازه */
export function applyModuleBulk(grants: string[], denies: string[], moduleCodes: string[], mode: 'all' | 'none' | 'reset') {
  const inModule = new Set(moduleCodes);
  const g = grants.filter((c) => !inModule.has(c));
  const d = denies.filter((c) => !inModule.has(c));
  if (mode === 'all') g.push(...moduleCodes);
  if (mode === 'none') d.push(...moduleCodes);
  return { grants: g, denies: d };
}
