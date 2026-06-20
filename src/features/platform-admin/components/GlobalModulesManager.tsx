'use client';

import { useState, useTransition } from 'react';
import { Boxes, ChevronDown, ChevronLeft, Loader2 } from 'lucide-react';
import { Alert } from '@/components/ui';
import { setModuleActiveAction, setFeatureActiveAction } from '@/features/platform-admin/actions';
import type { AdminModule, ModuleFeature } from '@/features/platform-admin/types';

type Props = {
  initialModules: AdminModule[];
  initialFeatures: ModuleFeature[];
};

// سوییچ ساده
function Toggle({
  checked, onChange, disabled,
}: { checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onChange}
      disabled={disabled}
      className="relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: checked ? 'var(--success)' : 'var(--border-strong)' }}
      aria-pressed={checked}
    >
      <span
        className="absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all"
        style={{ insetInlineStart: checked ? '1.5rem' : '0.25rem' }}
      />
    </button>
  );
}

export function GlobalModulesManager({ initialModules, initialFeatures }: Props) {
  const [modules, setModules] = useState(initialModules);
  const [features, setFeatures] = useState(initialFeatures);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [, startTransition] = useTransition();

  // گروه‌بندی زیرمجموعه‌ها بر اساس ماژول
  const featByModule: Record<string, ModuleFeature[]> = {};
  for (const f of features) {
    (featByModule[f.module_code] ??= []).push(f);
  }

  function toggleModule(m: AdminModule) {
    const next = !m.is_active;
    setBusy(`m:${m.code}`);
    setMsg(null);
    startTransition(async () => {
      const r = await setModuleActiveAction(m.code, next);
      if (r.status === 'success') {
        setModules((prev) => prev.map((x) => (x.code === m.code ? { ...x, is_active: next } : x)));
        setMsg({ type: 'success', text: `ماژول «${m.name}» برای همه‌ی شرکت‌ها ${next ? 'فعال' : 'غیرفعال'} شد` });
      } else {
        setMsg({ type: 'error', text: r.message });
      }
      setBusy(null);
    });
  }

  function toggleFeature(f: ModuleFeature) {
    const next = !f.is_active;
    setBusy(`f:${f.id}`);
    setMsg(null);
    startTransition(async () => {
      const r = await setFeatureActiveAction(f.id, next);
      if (r.status === 'success') {
        setFeatures((prev) => prev.map((x) => (x.id === f.id ? { ...x, is_active: next } : x)));
        setMsg({ type: 'success', text: `زیرمجموعه «${f.name}» برای همه‌ی شرکت‌ها ${next ? 'فعال' : 'غیرفعال'} شد` });
      } else {
        setMsg({ type: 'error', text: r.message });
      }
      setBusy(null);
    });
  }

  return (
    <div className="space-y-4">
      <Alert variant="info">
        تغییرات این بخش <strong>برای همه‌ی شرکت‌های ثبت‌شده</strong> اعمال می‌شود. غیرفعال‌کردن یک ماژول
        یا زیرمجموعه، آن را برای تمام شرکت‌ها از دسترس خارج می‌کند (مستقل از پلن یا تنظیمات تک‌تک شرکت‌ها).
      </Alert>

      {msg && <Alert variant={msg.type === 'error' ? 'danger' : 'success'}>{msg.text}</Alert>}

      <div className="space-y-2">
        {modules.map((m) => {
          const feats = featByModule[m.code] ?? [];
          const isOpen = expanded[m.code] ?? false;
          const moduleBusy = busy === `m:${m.code}`;
          return (
            <div
              key={m.code}
              className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-hidden"
            >
              {/* سطر ماژول */}
              <div className="flex items-center gap-3 p-4">
                {feats.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setExpanded((p) => ({ ...p, [m.code]: !isOpen }))}
                    className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  >
                    {isOpen ? <ChevronDown size={18} /> : <ChevronLeft size={18} />}
                  </button>
                ) : (
                  <span className="w-[18px]" />
                )}

                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg shrink-0"
                  style={{
                    backgroundColor: 'color-mix(in oklch, var(--accent) 12%, transparent)',
                    color: 'var(--accent)',
                  }}
                >
                  <Boxes size={18} />
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[var(--text-primary)] truncate max-w-full">{m.name}</span>
                    <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{m.code}</span>
                    {feats.length > 0 && (
                      <span className="text-xs text-[var(--text-tertiary)] whitespace-nowrap">
                        ({feats.length} زیرمجموعه)
                      </span>
                    )}
                  </div>
                  {m.description && (
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">{m.description}</p>
                  )}
                </div>

                {moduleBusy ? (
                  <Loader2 size={18} className="animate-spin text-[var(--text-tertiary)]" />
                ) : (
                  <Toggle checked={m.is_active} onChange={() => toggleModule(m)} disabled={!!busy} />
                )}
              </div>

              {/* زیرمجموعه‌ها */}
              {isOpen && feats.length > 0 && (
                <div className="border-t border-[var(--border-primary)] bg-[var(--bg-tertiary)]">
                  {feats.map((f) => {
                    const featBusy = busy === `f:${f.id}`;
                    return (
                      <div
                        key={f.id}
                        className="flex items-center gap-3 py-2.5 ps-6 pe-4 sm:ps-14 border-b border-[var(--border-primary)] last:border-b-0"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm text-[var(--text-primary)] truncate max-w-full">{f.name}</span>
                            <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{f.feature_code}</span>
                          </div>
                          {f.description && (
                            <p className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">{f.description}</p>
                          )}
                        </div>
                        {featBusy ? (
                          <Loader2 size={16} className="animate-spin text-[var(--text-tertiary)]" />
                        ) : (
                          <Toggle
                            checked={f.is_active}
                            onChange={() => toggleFeature(f)}
                            disabled={!!busy || !m.is_active}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
