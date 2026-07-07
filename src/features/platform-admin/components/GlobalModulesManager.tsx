'use client';

import { useEffect, useState, useTransition } from 'react';
import { Boxes, ChevronDown, ChevronLeft, Loader2 } from 'lucide-react';
import { Alert, Button, Input } from '@/components/ui';
import {
  setModuleActiveAction, setFeatureActiveAction,
  setModulePriceAction, setFeaturePriceAction,
} from '@/features/platform-admin/actions';
import { toFa } from '@/lib/utils';
import type { AdminModule, ModuleFeature } from '@/features/platform-admin/types';

type Props = {
  initialModules: AdminModule[];
  initialFeatures: ModuleFeature[];
};

function toToman(irr: number): string {
  return toFa(Math.round(irr / 10).toLocaleString('en-US'));
}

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

// ویرایش قیمت (تومان) + تخفیف٪ — قیمت به ریال ذخیره می‌شود (تومان×۱۰)
function PriceEditor({
  priceIrr, discountPercent, finalPrice, busy, disabled, onSave,
}: {
  priceIrr: number;
  discountPercent: number;
  finalPrice: number;
  busy: boolean;
  disabled?: boolean;
  onSave: (priceIrr: number, discountPercent: number) => void;
}) {
  const [toman, setToman] = useState(String(Math.round(priceIrr / 10)));
  const [disc, setDisc] = useState(String(discountPercent));

  // همگام‌سازی با مقدار جدید پس از ذخیره
  useEffect(() => { setToman(String(Math.round(priceIrr / 10))); }, [priceIrr]);
  useEffect(() => { setDisc(String(discountPercent)); }, [discountPercent]);

  const dirty = Number(toman) * 10 !== priceIrr || Number(disc) !== discountPercent;

  return (
    <div className="flex items-end gap-2 flex-wrap">
      <label className="flex flex-col gap-1">
        <span className="text-xs text-[var(--text-tertiary)]">قیمت (تومان)</span>
        <Input
          type="number"
          value={toman}
          onChange={(e) => setToman(e.target.value)}
          dir="ltr"
          min={0}
          disabled={busy || disabled}
          className="w-28 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-[var(--text-tertiary)]">تخفیف٪</span>
        <Input
          type="number"
          value={disc}
          onChange={(e) => setDisc(e.target.value)}
          dir="ltr"
          min={0}
          max={100}
          disabled={busy || disabled}
          className="w-16 text-sm"
        />
      </label>
      <span className="text-xs text-[var(--text-tertiary)] pb-2.5 whitespace-nowrap">
        نهایی: <span className="font-semibold text-[var(--text-secondary)] tabular-nums">{toToman(finalPrice)}</span> تومان
      </span>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        loading={busy}
        disabled={busy || disabled || !dirty}
        onClick={() => onSave(Number(toman) * 10, Number(disc))}
      >
        ذخیره قیمت
      </Button>
    </div>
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

  function saveModulePrice(m: AdminModule, priceIrr: number, discountPercent: number) {
    setBusy(`mp:${m.code}`);
    setMsg(null);
    startTransition(async () => {
      const r = await setModulePriceAction(m.code, priceIrr, discountPercent);
      if (r.status === 'success') {
        setModules((prev) => prev.map((x) => (x.code === m.code ? { ...x, ...r.data } : x)));
        setMsg({ type: 'success', text: `قیمت ماژول «${m.name}» ذخیره شد` });
      } else {
        setMsg({ type: 'error', text: r.message });
      }
      setBusy(null);
    });
  }

  function saveFeaturePrice(f: ModuleFeature, priceIrr: number, discountPercent: number) {
    setBusy(`fp:${f.id}`);
    setMsg(null);
    startTransition(async () => {
      const r = await setFeaturePriceAction(f.id, priceIrr, discountPercent);
      if (r.status === 'success') {
        setFeatures((prev) => prev.map((x) => (x.id === f.id ? { ...x, ...r.data } : x)));
        setMsg({ type: 'success', text: `قیمت زیرمجموعه «${f.name}» ذخیره شد` });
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
          const modulePriceBusy = busy === `mp:${m.code}`;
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

              {/* ویرایش قیمت ماژول */}
              <div className="flex justify-end px-4 pb-3 border-t border-dashed border-[var(--border-primary)] pt-3">
                <PriceEditor
                  priceIrr={m.price_irr}
                  discountPercent={m.discount_percent}
                  finalPrice={m.final_price}
                  busy={modulePriceBusy}
                  disabled={!!busy && !modulePriceBusy}
                  onSave={(p, d) => saveModulePrice(m, p, d)}
                />
              </div>

              {/* زیرمجموعه‌ها */}
              {isOpen && feats.length > 0 && (
                <div className="border-t border-[var(--border-primary)] bg-[var(--bg-tertiary)]">
                  {feats.map((f) => {
                    const featBusy = busy === `f:${f.id}`;
                    const featPriceBusy = busy === `fp:${f.id}`;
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
                        {/* ویرایش قیمت زیرمجموعه */}
                        <div className="flex justify-end mt-2">
                          <PriceEditor
                            priceIrr={f.price_irr}
                            discountPercent={f.discount_percent}
                            finalPrice={f.final_price}
                            busy={featPriceBusy}
                            disabled={!!busy && !featPriceBusy}
                            onSave={(p, d) => saveFeaturePrice(f, p, d)}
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
    </div>
  );
}
