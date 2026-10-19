'use server';

import { loadPermissions } from '../server/guard';

/** دسترسی کاربر جاری در شرکت (همان منبع صفحه‌های سرور: مجوزهای مؤثر + مالک) — برای فیلتر منوی کناری */
export async function getMyAccessAction(tenantId: string): Promise<{ permissions: string[]; isOwner: boolean }> {
  const p = await loadPermissions(tenantId);
  return { permissions: [...p.permissions], isOwner: p.isOwner };
}
