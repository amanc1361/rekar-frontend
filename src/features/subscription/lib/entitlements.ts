import type { EntitlementModule } from '../api';

// FeatureGate — بررسی روشن/خاموش بودن ماژول یا زیرمجموعه بر اساس entitlements شرکت.
// معنای «نبودن کد در نقشه» = روشن (تخریب آرام): اگر entitlements بارگیری نشود یا کدی
// در پاسخ نباشد، آیتم نمایش داده می‌شود — دقیقاً مثل رفتار قبلیِ ماژول‌ها.
export type FeatureGate = {
  loaded: boolean;
  isModuleEnabled: (code?: string) => boolean;
  isFeatureEnabled: (code?: string) => boolean;
};

export function buildFeatureGate(mods: EntitlementModule[] | null): FeatureGate {
  const moduleMap = new Map<string, boolean>();
  const featureMap = new Map<string, boolean>();
  if (mods) {
    for (const m of mods) {
      moduleMap.set(m.code, m.enabled);
      for (const f of m.features ?? []) featureMap.set(f.feature_code, f.enabled);
    }
  }
  return {
    loaded: moduleMap.size > 0,
    isModuleEnabled: (code) => {
      if (!code) return true;
      const e = moduleMap.get(code);
      return e === undefined ? true : e;
    },
    isFeatureEnabled: (code) => {
      if (!code) return true;
      const e = featureMap.get(code);
      return e === undefined ? true : e;
    },
  };
}
