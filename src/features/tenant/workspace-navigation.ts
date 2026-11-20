import 'server-only';
import { cache } from 'react';
import { getTenantNavSections } from '@/constants/app';
import { loadPermissions } from '@/features/rbac/server/guard';
import { hasAnyPerm, hasModuleAccess } from '@/features/rbac/lib/modulePerms';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import type { Shortcut } from './components/WorkspaceShortcuts';

export const getWorkspaceNavigation = cache(async (tenantId: string) => {
  const [access, result] = await Promise.all([loadPermissions(tenantId), getMyEntitlementsAction(tenantId)]);
  const modules = new Map((result.status === 'success' ? result.data : []).map(m => [m.code, m]));
  const links = new Map<string, Shortcut>();
  const base = `/tenants/${tenantId}`;
  for (const section of getTenantNavSections(tenantId)) {
    for (const item of section.items) {
      const module = item.moduleCode ? modules.get(item.moduleCode) : undefined;
      if (item.href === base || item.disabled || (item.ownerOnly && !access.isOwner) || !hasAnyPerm(access, item.perm)) continue;
      if (item.moduleCode && (!module?.enabled || !hasModuleAccess(access, item.moduleCode))) continue;
      const accent = item.accentKey ?? 'management';
      const add = (href: string, label: string) => links.set(href, { href, label, accent });
      add(item.href, item.label);
      for (const child of item.children ?? []) {
        if (child.disabled || (child.ownerOnly && !access.isOwner) || !hasAnyPerm(access, child.perm)) continue;
        if (module?.features?.some(f => f.feature_code === child.featureCode && !f.enabled)) continue;
        if (child.href !== item.href) add(child.href, child.label);
        if (child.href === base + '/inventory/products' && hasAnyPerm(access, 'inv:product:create')) add(child.href + '/new', 'کالای جدید');
        if (child.href === base + '/store/invoices' && hasAnyPerm(access, 'store:sale:create')) add(child.href + '/sale/new', 'فاکتور فروش جدید');
      }
    }
  }
  // Detail reports and create forms inherit their parent module and feature gates.
  const extra = [
    ['/accounting/reports', '/accounting/reports/profit-loss', 'صورت سود و زیان', 'acc:report:read'],
    ['/accounting/reports', '/accounting/reports/aging', 'سن مطالبات و بدهی‌ها', 'acc:report:read'],
    ['/treasury/reports', '/treasury/reports/liquidity', 'گزارش نقدینگی', 'treasury:report:read'],
    ['/treasury/reports', '/treasury/reports/cheques-due', 'چک‌های سررسید', 'treasury:report:read'],
    ['/treasury/reports', '/treasury/reports/party-turnover', 'گردش حساب شخص', 'treasury:report:read|acc:report:read'],
    ['/inventory/reports', '/inventory/reports/kardex', 'کاردکس کالا', 'inv:report:read'],
    ['/inventory/products', '/inventory/stock', 'موجودی انبار', 'inv:stock:read'],
  ];
  for (const [parent, path, label, perm] of extra) {
    const section = links.get(base + parent);
    if (section && hasAnyPerm(access, perm)) links.set(base + path, { href: base + path, label, accent: section.accent });
  }
  const defaults = ['/store/invoices', '/inventory/products', '/accounting/journal', '/store/parties', '/inventory/products/new', '/treasury/vouchers'];
  const ordered = new Map(defaults.map(path => base + path).filter(path => links.has(path)).map(path => [path, links.get(path)!]));
  return { access, links: [...new Map([...ordered, ...links]).values()] };
});
