'use client';

import { useMemo, useState, useTransition } from 'react';
import { Boxes, ChevronDown, ChevronLeft } from 'lucide-react';
import { Alert, Input } from '@/components/ui';
import { SaveBar } from './SaveBar';
import {
  setModuleActiveAction, setFeatureActiveAction,
} from '@/features/platform-admin/actions';
import { toEn, toFa } from '@/lib/utils';
import type { AdminModule, ModuleFeature } from '@/features/platform-admin/types';

type Props = {
  initialModules: AdminModule[];
  initialFeatures: ModuleFeature[];
};

/** وضعیت ویرایش‌شده‌ی یک ردیف (ماژول یا زیرمجموعه) */
type Draft = { active: boolean };

function draftOf(row: { is_active: boolean }): Draft {
  return { active: row.is_active };
}

function isDirty(d: Draft, row: { is_active: boolean }) {
  return d.active !== row.is_active;
}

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
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [, startTransition] = useTransition();

  // پیش‌نویس تغییرات — کلید: `m:<code>` برای ماژول و `f:<id>` برای زیرمجموعه
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => {
    const d: Record<string, Draft> = {};
    for (const m of initialModules) d[`m:${m.code}`] = draftOf(m);
    for (const f of initialFeatures) d[`f:${f.id}`] = draftOf(f);
    return d;
  });

  function patchDraft(key: string, patch: Partial<Draft>) {
    setDrafts((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
  }

  // گروه‌بندی زیرمجموعه‌ها بر اساس ماژول
  const featByModule: Record<string, ModuleFeature[]> = {};
  for (const f of features) {
    (featByModule[f.module_code] ??= []).push(f);
  }

  // ردیف‌های تغییرکرده
  const dirtyKeys = useMemo(() => {
    const keys: string[] = [];
    for (const m of modules) if (isDirty(drafts[`m:${m.code}`] ?? draftOf(m), m)) keys.push(`m:${m.code}`);
    for (const f of features) if (isDirty(drafts[`f:${f.id}`] ?? draftOf(f), f)) keys.push(`f:${f.id}`);
    return keys;
  }, [drafts, modules, features]);

  const dirtyCount = dirtyKeys.length;

  function resetAll() {
    const d: Record<string, Draft> = {};
    for (const m of modules) d[`m:${m.code}`] = draftOf(m);
    for (const f of features) d[`f:${f.id}`] = draftOf(f);
    setDrafts(d);
    setMsg(null);
  }

  // ذخیره‌ی یکجای همه‌ی تغییرات
  function saveAll() {
    if (!dirtyCount || saving) return;
    setSaving(true);
    setMsg(null);

    startTransition(async () => {
      const errors: string[] = [];
      const nextModules = [...modules];
      const nextFeatures = [...features];

      for (const m of modules) {
        const d = drafts[`m:${m.code}`];
        if (!d || !isDirty(d, m)) continue;
        const i = nextModules.findIndex((x) => x.code === m.code);

        if (d.active !== m.is_active) {
          const r = await setModuleActiveAction(m.code, d.active);
          if (r.status === 'success') nextModules[i] = { ...nextModules[i], is_active: d.active };
          else errors.push(`وضعیت «${m.name}»: ${r.message}`);
        }
      }

      for (const f of features) {
        const d = drafts[`f:${f.id}`];
        if (!d || !isDirty(d, f)) continue;
        const i = nextFeatures.findIndex((x) => x.id === f.id);

        if (d.active !== f.is_active) {
          const r = await setFeatureActiveAction(f.id, d.active);
          if (r.status === 'success') nextFeatures[i] = { ...nextFeatures[i], is_active: d.active };
          else errors.push(`وضعیت «${f.name}»: ${r.message}`);
        }
      }

      setModules(nextModules);
      setFeatures(nextFeatures);

      // پیش‌نویس را با نتیجه‌ی واقعی سرور همگام کن (ردیف‌های ناموفق dirty می‌مانند)
      const synced: Record<string, Draft> = {};
      for (const m of nextModules) synced[`m:${m.code}`] = draftOf(m);
      for (const f of nextFeatures) synced[`f:${f.id}`] = draftOf(f);
      setDrafts((prev) => {
        const out = { ...synced };
        for (const key of Object.keys(prev)) {
          const row =
            key.startsWith('m:')
              ? nextModules.find((x) => `m:${x.code}` === key)
              : nextFeatures.find((x) => `f:${x.id}` === key);
          if (row && isDirty(prev[key], row) && errors.length) out[key] = prev[key];
        }
        return out;
      });

      setMsg(
        errors.length
          ? { type: 'error', text: `برخی تغییرات ذخیره نشد — ${errors.join('؛ ')}` }
          : { type: 'success', text: `${toFa(dirtyCount)} تغییر با موفقیت ذخیره شد` },
      );
      setSaving(false);
    });
  }

  return (
    <div className="space-y-4">
      <Alert variant="info">
        تغییرات این بخش <strong>برای همه‌ی شرکت‌های ثبت‌شده</strong> اعمال می‌شود. غیرفعال‌کردن یک ماژول
        یا زیرمجموعه، آن را برای تمام شرکت‌ها از دسترس خارج می‌کند (مستقل از پلن یا تنظیمات تک‌تک شرکت‌ها).
        تغییرات تا زمانی که دکمه‌ی <strong>ذخیره‌ی همه‌ی تغییرات</strong> را نزنید اعمال نمی‌شوند.
      </Alert>

      {msg && <Alert variant={msg.type === 'error' ? 'danger' : 'success'}>{msg.text}</Alert>}

      <div className="space-y-2">
        {modules.map((m) => {
          const feats = featByModule[m.code] ?? [];
          const isOpen = expanded[m.code] ?? false;
          const mKey = `m:${m.code}`;
          const mDraft = drafts[mKey] ?? draftOf(m);
          const mDirty = isDirty(mDraft, m);
          return (
            <div
              key={m.code}
              className="rounded-xl border bg-[var(--bg-elevated)] overflow-hidden transition-colors"
              style={{ borderColor: mDirty ? 'var(--warning)' : 'var(--border-primary)' }}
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
                        ({toFa(feats.length)} زیرمجموعه)
                      </span>
                    )}
                    {mDirty && (
                      <span className="text-xs text-[var(--warning)] whitespace-nowrap">● ذخیره‌نشده</span>
                    )}
                  </div>
                  {m.description && (
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">{m.description}</p>
                  )}
                </div>

                <Toggle
                  checked={mDraft.active}
                  onChange={() => patchDraft(mKey, { active: !mDraft.active })}
                  disabled={saving}
                />
              </div>

              {/* زیرمجموعه‌ها */}
              {isOpen && feats.length > 0 && (
                <div className="border-t border-[var(--border-primary)] bg-[var(--bg-tertiary)]">
                  {feats.map((f) => {
                    const fKey = `f:${f.id}`;
                    const fDraft = drafts[fKey] ?? draftOf(f);
                    const fDirty = isDirty(fDraft, f);
                    return (
                      <div
                        key={f.id}
                        className="py-2.5 ps-6 pe-4 sm:ps-14 border-b border-[var(--border-primary)] last:border-b-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm text-[var(--text-primary)] truncate max-w-full">{f.name}</span>
                              <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{f.feature_code}</span>
                              {fDirty && (
                                <span className="text-xs text-[var(--warning)] whitespace-nowrap">● ذخیره‌نشده</span>
                              )}
                            </div>
                            {f.description && (
                              <p className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">{f.description}</p>
                            )}
                          </div>
                          <Toggle
                            checked={fDraft.active}
                            onChange={() => patchDraft(fKey, { active: !fDraft.active })}
                            disabled={saving || !mDraft.active}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <SaveBar dirtyCount={dirtyCount} saving={saving} onSave={saveAll} onReset={resetAll} />
    </div>
  );
}
