'use client';

import { useEffect, useMemo, useState } from 'react';
import { Calculator, Check } from 'lucide-react';
import { cn, formatNumber } from '@/lib/utils';
import type { Product, ProductOption, OptionSelection, PricingMode } from '@/types/api';

/**
 * computePriceLocal — آینه‌ی دقیق موتور backend (domain.ComputePrice) برای نمایش زنده بدون شبکه.
 * منبع حقیقت backend است؛ این فقط برای UX لحظه‌ای است و هنگام ثبت، backend دوباره حساب می‌کند.
 */
export function computePriceLocal(product: Product, sel: OptionSelection[]) {
  const options = product.options ?? [];
  const mode: PricingMode = product.pricing_mode ?? 'fixed';
  const bp = Number(product.base_price || 0) || 0;
  const byKey = new Map(sel.map((s) => [s.key, s]));
  const num = (role: string) => {
    const o = options.find((x) => x.kind === 'number' && x.role === role);
    if (!o) return { v: NaN, o: null as ProductOption | null };
    const s = byKey.get(o.key);
    const v = s?.num !== undefined && s.num !== '' ? Number(s.num) : Number(o.default_value ?? NaN);
    return { v, o };
  };
  const errs: string[] = [];
  const chk = (o: ProductOption | null, v: number) => {
    if (!o) return;
    if (!(v > 0)) errs.push(`${o.label} باید بزرگ‌تر از صفر باشد`);
    else {
      if (o.min_value && v < Number(o.min_value)) errs.push(`${o.label} کمتر از حداقل (${o.min_value})`);
      if (o.max_value && v > Number(o.max_value)) errs.push(`${o.label} بیشتر از حداکثر (${o.max_value})`);
    }
  };

  let units = 1; const parts: string[] = [];
  const unitLabel = product.pricing_unit_label || '';
  if (mode === 'per_area') {
    const w = num('width'), h = num('height'); chk(w.o, w.v); chk(h.o, h.v);
    if (!w.o || !h.o) errs.push('گزینه‌های عرض و ارتفاع برای این کالا ذخیره نشده — در صفحه‌ی کالا، پنل قیمت‌گذاری را تکمیل و ذخیره کنید');
    units = (w.v || 0) * (h.v || 0);
    if (w.v > 0 && h.v > 0) parts.push(`${w.v}×${h.v} = ${+units.toFixed(3)} ${unitLabel || 'مترمربع'}`);
  } else if (mode === 'per_length') {
    const l = num('length'); chk(l.o, l.v); if (!l.o) errs.push('گزینه‌ی طول برای این کالا ذخیره نشده — پنل قیمت‌گذاری کالا را تکمیل کنید');
    units = l.v || 0; if (l.v > 0) parts.push(`${l.v} ${unitLabel || 'متر'}`);
  } else if (mode === 'per_unit') {
    const q = num('quantity'); chk(q.o, q.v); if (!q.o) errs.push('گزینه‌ی مقدار برای این کالا ذخیره نشده — پنل قیمت‌گذاری کالا را تکمیل کنید');
    units = q.v || 0; if (q.v > 0) parts.push(`${q.v} ${unitLabel || q.o?.unit_label || ''}`.trim());
  }
  let total = bp * units;
  const adjustments: Array<{ label: string; amount: number }> = [];
  const sorted = [...options].sort((a, b) => a.sort_order - b.sort_order);
  for (const o of sorted) {
    const s = byKey.get(o.key);
    if (o.kind === 'select') {
      if (!s?.value) { if (o.is_required) errs.push(`${o.label} را انتخاب کنید`); continue; }
      const v = o.values.find((x) => x.value === s.value && x.is_active);
      if (!v) { errs.push(`${o.label}: مقدار نامعتبر`); continue; }
      parts.push(`${o.label}: ${v.value}`);
      const d = Number(v.price_delta) || 0;
      if (d) { const amt = v.delta_mode === 'per_base' ? d * units : d; adjustments.push({ label: `${o.label} ${v.value}`, amount: amt }); total += amt; }
    } else if (o.kind === 'addon') {
      if (!(s?.value === '1' || s?.value === 'true')) continue;
      const d = Number(o.addon_price) || 0;
      const amt = o.addon_price_mode === 'per_base' ? d * units : d;
      parts.push(o.label); adjustments.push({ label: o.label, amount: amt }); total += amt;
    }
  }
  return { unitPrice: Math.round(total), baseUnits: units, baseAmount: bp * units, adjustments, summary: parts.join(' · '), errors: errs, valid: errs.length === 0 };
}

export function isParametric(p: Product | null | undefined): boolean {
  if (!p) return false;
  return (p.pricing_mode && p.pricing_mode !== 'fixed') || (p.options?.length ?? 0) > 0;
}

type Props = {
  product: Product;
  value: OptionSelection[];
  onChange: (sel: OptionSelection[], result: ReturnType<typeof computePriceLocal>) => void;
  compact?: boolean;
};

/**
 * LineOptionsPicker — گزینه‌های محصول پارامتری زیر ردیف فاکتور، با قیمت زنده.
 * ریسپانسیو: در موبایل تک‌ستون، در دسکتاپ چندستون.
 */
export function LineOptionsPicker({ product, value, onChange, compact }: Props) {
  const options = useMemo(() => [...(product.options ?? [])].sort((a, b) => a.sort_order - b.sort_order), [product.options]);
  const [sel, setSel] = useState<OptionSelection[]>(() => {
    if (value.length) return value;
    // مقداردهی اولیه از پیش‌فرض‌ها
    return options.map((o) => o.kind === 'number' ? { key: o.key, num: o.default_value ?? '' } : o.kind === 'select' ? { key: o.key, value: '' } : { key: o.key, value: '0' });
  });
  const result = useMemo(() => computePriceLocal(product, sel), [product, sel]);

  useEffect(() => { onChange(sel, result); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [sel]);

  const get = (k: string) => sel.find((s) => s.key === k);
  const set = (k: string, patch: Partial<OptionSelection>) =>
    setSel((p) => (p.some((s) => s.key === k) ? p.map((s) => (s.key === k ? { ...s, ...patch } : s)) : [...p, { key: k, ...patch }]));

  const numbers = options.filter((o) => o.kind === 'number');
  const selects = options.filter((o) => o.kind === 'select');
  const addons = options.filter((o) => o.kind === 'addon');

  return (
    <div className={cn('rounded-lg border border-[var(--color-brand-600)]/30 bg-[var(--color-brand-500)]/[0.03] p-3', compact ? 'space-y-2' : 'space-y-3')}>
      <div className="flex items-center gap-1.5 text-xs text-[var(--color-brand-600)]">
        <Calculator size={13} /> مشخصات این ردیف
      </div>

      {(numbers.length > 0 || selects.length > 0) && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {numbers.map((o) => (
            <label key={o.key} className="block">
              <span className="block text-[11px] text-[var(--text-secondary)] mb-1">{o.label}{o.is_required && ' *'}</span>
              <div className="relative">
                <input
                  type="number" dir="ltr" inputMode="decimal"
                  min={o.min_value ?? undefined} max={o.max_value ?? undefined} step={o.step_value ?? 'any'}
                  value={get(o.key)?.num ?? ''}
                  onChange={(e) => set(o.key, { num: e.target.value })}
                  className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 pe-10 text-sm text-end tabular-nums focus:outline-none focus:border-[var(--color-brand-600)]"
                />
                {o.unit_label && <span className="absolute inset-y-0 start-2 flex items-center text-[10px] text-[var(--text-tertiary)]">{o.unit_label}</span>}
              </div>
            </label>
          ))}
          {selects.map((o) => (
            <label key={o.key} className="block">
              <span className="block text-[11px] text-[var(--text-secondary)] mb-1">{o.label}{o.is_required && ' *'}</span>
              <select
                value={get(o.key)?.value ?? ''}
                onChange={(e) => set(o.key, { value: e.target.value })}
                className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm focus:outline-none focus:border-[var(--color-brand-600)]"
              >
                <option value="">— انتخاب —</option>
                {o.values.filter((v) => v.is_active).map((v) => (
                  <option key={v.id} value={v.value}>
                    {v.value}{Number(v.price_delta) ? ` (${Number(v.price_delta) > 0 ? '+' : ''}${formatNumber(v.price_delta)}${v.delta_mode === 'per_base' ? '/واحد' : ''})` : ''}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      {addons.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {addons.map((o) => {
            const on = get(o.key)?.value === '1';
            return (
              <button key={o.key} type="button" onClick={() => set(o.key, { value: on ? '0' : '1' })} aria-pressed={on}
                className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors',
                  on ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white' : 'border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--text-tertiary)]')}>
                {on && <Check size={12} />}
                {o.label}
                <span className={cn('text-[10px]', on ? 'text-white/80' : 'text-[var(--text-tertiary)]')}>
                  {Number(o.addon_price) > 0 ? `+${formatNumber(o.addon_price)}${o.addon_price_mode === 'per_base' ? '/' + (product.pricing_unit_label || 'واحد') : ''}` : ''}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* قیمت زنده */}
      <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-[var(--border-primary)]/60">
        <div className="min-w-0 text-xs">
          {result.valid ? (
            <>
              <span className="text-[var(--text-secondary)]">{result.summary || '—'}</span>
              {result.adjustments.length > 0 && (
                <span className="text-[var(--text-tertiary)]"> · پایه {formatNumber(Math.round(result.baseAmount))}{result.adjustments.map((a) => ` + ${formatNumber(Math.round(a.amount))}`).join('')}</span>
              )}
            </>
          ) : (
            <span className="text-[var(--danger)]">{result.errors[0]}</span>
          )}
        </div>
        <div className="text-end shrink-0">
          <span className="text-[10px] text-[var(--text-tertiary)] block">قیمت هر واحد</span>
          <span className={cn('text-base font-semibold tabular-nums', result.valid ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]')}>
            {result.valid ? formatNumber(result.unitPrice) : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}
