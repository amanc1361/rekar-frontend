// ── کمکی‌های سمت سرور ماژول تیکتینگ ──────────────────────────────
// فقط در Server Component ها استفاده شود.

import 'server-only';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';
import { listMembersAction } from '@/features/tenant/actions/tenant';

export type TicketPerms = {
  read: boolean;
  create: boolean;
  reply: boolean;
  assign: boolean;
  close: boolean;
  manage: boolean;
  report: boolean;
  settingsRead: boolean;
  settingsUpdate: boolean;
};

/** مجوزهای کاربر جاری در ماژول — آینه‌ی کدهای seed شده در مهاجرت ۰۰۰۰۹۱ */
export async function loadTicketPerms(tenantId: string): Promise<TicketPerms> {
  const ctx = await loadPermissions(tenantId);
  const can = (code: string) => hasPermission(ctx, code);
  return {
    read: can('ticketing:ticket:read'),
    create: can('ticketing:ticket:create'),
    reply: can('ticketing:ticket:reply'),
    assign: can('ticketing:ticket:assign'),
    close: can('ticketing:ticket:close') || can('ticketing:ticket:manage'),
    manage: can('ticketing:ticket:manage'),
    report: can('ticketing:report:read'),
    settingsRead: can('ticketing:settings:read'),
    settingsUpdate: can('ticketing:settings:update'),
  };
}

/** ماژول برای این شرکت فعال است؟ (fail-open مثل بقیه‌ی ماژول‌ها) */
export async function isTicketModuleEnabled(tenantId: string): Promise<boolean> {
  const ent = await getMyEntitlementsAction(tenantId);
  const gate = buildFeatureGate(ent.status === 'success' ? ent.data : null);
  return !gate.loaded || gate.isModuleEnabled('TICKET');
}

/**
 * اعضای فعال شرکت برای انتخاب کارشناس/گیرنده. اگر کاربر مجوز دیدن اعضا را
 * نداشته باشد، فهرست خالی برمی‌گردد و فرم‌ها بدون آن کار می‌کنند.
 */
export async function loadMemberOptions(tenantId: string): Promise<{ user_id: string; full_name: string }[]> {
  const r = await listMembersAction(tenantId);
  if (r.status !== 'success') return [];
  return r.data
    .filter((m) => m.is_active)
    .map((m) => ({ user_id: m.user_id, full_name: m.full_name }))
    .sort((a, b) => a.full_name.localeCompare(b.full_name, 'fa'));
}
