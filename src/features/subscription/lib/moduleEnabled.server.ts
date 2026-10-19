import 'server-only';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';

/** ماژول برای این شرکت فعال است؟ (همان منبع منوی کناری؛ fail-open) */
export async function isModuleEnabledServer(tenantId: string, moduleCode: string): Promise<boolean> {
  const r = await getMyEntitlementsAction(tenantId);
  return buildFeatureGate(r.status === 'success' ? r.data : null).isModuleEnabled(moduleCode);
}
