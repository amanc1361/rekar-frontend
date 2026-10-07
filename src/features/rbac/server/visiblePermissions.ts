import 'server-only';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';
import { moduleKey } from '@/features/rbac/lib/modules';
import type { Permission } from '@/types/api';

/** فقط مجوزهای ماژول‌های خریداری‌شده‌ی شرکت (هم‌سو با منوی کناری)؛ ماژول‌های بی‌اشتراک (شرکت، تیکت، اعلان…) همیشه دیده می‌شوند */
export async function visiblePermissions(tenantId: string, permissions: Permission[]): Promise<Permission[]> {
  const r = await getMyEntitlementsAction(tenantId);
  const gate = buildFeatureGate(r.status === 'success' ? r.data : null);
  if (!gate.loaded) return permissions;
  return permissions.filter((p) => gate.isModuleEnabled(moduleKey(p.module_code)));
}
