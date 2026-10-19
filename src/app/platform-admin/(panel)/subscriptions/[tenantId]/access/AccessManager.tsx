'use client';

import { useState, useTransition } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { setTenantOverrideAction, clearTenantOverrideAction } from '@/features/platform-admin/actions';
import type { EffectiveModule } from '@/features/platform-admin/types';

type Props = {
  tenantId: string;
  initial: EffectiveModule[];
};

const SOURCE_LABEL: Record<string, string> = {
  plan: 'طبق پلن',
  override: 'تنظیم دستی',
  default_off: 'خارج پلن',
  global_off: 'غیرفعال سراسری',
  core: 'پایه (رایگان)',
};

// سوییچ ساده‌ی روشن/خاموش (دکمه‌ی native، نه فرم‌سوییچ)
function Switch({
  on, onChange, disabled,
}: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
        on ? 'bg-[var(--color-brand-500,#6366f1)]' : 'bg-[var(--border-primary,#d1d5db)]',
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
    >
      <span
        className={[
          'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
          on ? 'translate-x-1' : 'translate-x-6',
        ].join(' ')}
      />
    </button>
  );
}

export function AccessManager({ tenantId, initial }: Props) {
  const [modules, setModules] = useState<EffectiveModule[]>(initial);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [pending, startTransition] = useTransition();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = (mutate: (mods: EffectiveModule[]) => EffectiveModule[]) => {
    setModules((prev) => mutate(structuredClone(prev)));
  };

  const toggleModule = (code: string, next: boolean) => {
    setBusyKey(code);
    setError(null);
    startTransition(async () => {
      const r = await setTenantOverrideAction(tenantId, code, next);
      if (r.status === 'error') { setError(r.message); setBusyKey(null); return; }
      refresh((mods) => {
        const m = mods.find((x) => x.code === code);
        if (m) {
          m.enabled = next;
          m.source = 'override';
          // اگر ماژول خاموش شد، زیرمجموعه‌ها هم در نمایش خاموش می‌شوند
          if (!next) m.features.forEach((f) => { f.enabled = false; if (f.source !== 'global_off') f.source = 'default_off'; });
          else m.features.forEach((f) => { if (f.source !== 'override' && f.source !== 'global_off') f.enabled = true; });
        }
        return mods;
      });
      setBusyKey(null);
    });
  };

  const toggleFeature = (moduleCode: string, featureCode: string, next: boolean) => {
    setBusyKey(featureCode);
    setError(null);
    startTransition(async () => {
      const r = await setTenantOverrideAction(tenantId, moduleCode, next, featureCode);
      if (r.status === 'error') { setError(r.message); setBusyKey(null); return; }
      refresh((mods) => {
        const f = mods.find((x) => x.code === moduleCode)?.features.find((y) => y.feature_code === featureCode);
        if (f) { f.enabled = next; f.source = 'override'; }
        return mods;
      });
      setBusyKey(null);
    });
  };

  const resetModule = (code: string) => {
    setBusyKey(code);
    setError(null);
    startTransition(async () => {
      const r = await clearTenantOverrideAction(tenantId, code);
      if (r.status === 'error') { setError(r.message); setBusyKey(null); return; }
      // بازخوانی کامل از سرور برای دیدن وضعیت طبق پلن
      const { getTenantEntitlementsAction } = await import('@/features/platform-admin/actions');
      const fresh = await getTenantEntitlementsAction(tenantId);
      if (fresh.status === 'success') setModules(fresh.data);
      setBusyKey(null);
    });
  };

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-lg border border-[var(--danger,#dc2626)] bg-[var(--danger-bg,#fef2f2)] p-3 text-sm text-[var(--danger,#dc2626)]">
          {error}
        </div>
      )}

      {modules.map((m) => {
        const isOpen = expanded[m.code];
        const hasFeatures = m.features.length > 0;
        return (
          <div key={m.code} className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated,#fff)]">
            <div className="flex items-center gap-3 p-4">
              {/* خاموشِ سراسری از پنل «کنترل سراسری ماژول‌ها» می‌آید و override تک‌شرکتی نمی‌تواند روشنش کند */}
              <Switch
                on={m.enabled}
                disabled={m.source === 'global_off' || (pending && busyKey === m.code)}
                onChange={(v) => toggleModule(m.code, v)}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[var(--text-primary)]">{m.name}</span>
                  <span className="text-[10px] rounded px-1.5 py-0.5 bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                    {SOURCE_LABEL[m.source] ?? m.source}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-tertiary)]">{m.code}</span>
              </div>
              {m.source === 'override' && (
                <button
                  type="button"
                  onClick={() => resetModule(m.code)}
                  disabled={pending}
                  className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
                  title="بازگشت به تنظیم پلن"
                >
                  <RotateCcw size={13} /> پیش‌فرض
                </button>
              )}
              {hasFeatures && (
                <button
                  type="button"
                  onClick={() => setExpanded((e) => ({ ...e, [m.code]: !e[m.code] }))}
                  className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  aria-label="زیرمجموعه‌ها"
                >
                  {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              )}
            </div>

            {isOpen && hasFeatures && (
              <div className="border-t border-[var(--border-secondary)] px-4 py-2 space-y-1">
                {m.features.map((f) => (
                  <div key={f.feature_code} className="flex items-center gap-3 py-2">
                    <Switch
                      on={f.enabled}
                      disabled={!m.enabled || f.source === 'global_off' || (pending && busyKey === f.feature_code)}
                      onChange={(v) => toggleFeature(m.code, f.feature_code, v)}
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-[var(--text-secondary)]">{f.name}</span>
                      {(f.source === 'override' || f.source === 'global_off') && (
                        <span className="ms-2 text-[10px] rounded px-1.5 py-0.5 bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
                          {SOURCE_LABEL[f.source]}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
