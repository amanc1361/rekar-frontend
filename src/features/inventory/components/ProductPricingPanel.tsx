'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  Calculator, Square, Ruler, Hash, Plus, Trash2, Save, Check, ToggleLeft,
  ListChecks, SlidersHorizontal, Sparkles, ChevronDown, ChevronUp, Factory,
} from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { replaceProductOptionsAction, updateProductPricingAction, updateProductionModeAction, type ProductOptionInput } from '@/features/inventory/actions';
import { cn, formatNumber } from '@/lib/utils';
import type { Product, ProductOption, PricingMode, OptionKind, OptionRole, PriceDeltaMode } from '@/types/api';

type Props = { tenantId: string; product: Product };

// ── الگوهای قیمت‌گذاری (کاربرپسند: به‌جای فرمول، کارت انتخاب می‌کند) ──
const MODES: Array<{ v: PricingMode; title: string; desc: string; unit: string; icon: typeof Square; roles: Array<{ role: OptionRole; label: string; unit: string }> }> = [
  { v: 'fixed',      title: 'قیمت ثابت',   desc: 'یک قیمت برای هر عدد — کالای معمولی', unit: '',         icon: Hash,   roles: [] },
  { v: 'per_area',   title: 'مترمربعی',   desc: 'بنر، شیشه، کاشی، فرش — عرض × ارتفاع', unit: 'مترمربع', icon: Square, roles: [{ role: 'width', label: 'عرض', unit: 'متر' }, { role: 'height', label: 'ارتفاع', unit: 'متر' }] },
  { v: 'per_length', title: 'متری',       desc: 'پارچه، کابل، پروفیل — بر اساس طول',   unit: 'متر',     icon: Ruler,  roles: [{ role: 'length', label: 'طول', unit: 'متر' }] },
  { v: 'per_unit',   title: 'واحدی/ساعتی', desc: 'خدمات ساعتی، تعداد — مقدار × نرخ', unit: 'ساعت',    icon: Calculator, roles: [{ role: 'quantity', label: 'مقدار', unit: 'ساعت' }] },
];

type EditValue = { uid: string; value: string; price_delta: string; delta_mode: PriceDeltaMode };
type EditOption = {
  uid: string; key: string; label: string; kind: OptionKind; role: OptionRole; is_required: boolean;
  min_value: string; max_value: string; default_value: string; unit_label: string;
  addon_price: string; addon_price_mode: PriceDeltaMode; values: EditValue[]; open: boolean;
};

const uid = () => Math.random().toString(36).slice(2, 9);
const slug = (s: string) => s.trim().toLowerCase().replace(/[^\w\u0600-\u06FF]+/g, '_').slice(0, 40) || uid();

function fromOption(o: ProductOption): EditOption {
  return {
    uid: o.id, key: o.key, label: o.label, kind: o.kind, role: o.role, is_required: o.is_required,
    min_value: o.min_value ?? '', max_value: o.max_value ?? '', default_value: o.default_value ?? '',
    unit_label: o.unit_label, addon_price: o.addon_price, addon_price_mode: o.addon_price_mode,
    values: o.values.map((v) => ({ uid: v.id, value: v.value, price_delta: v.price_delta, delta_mode: v.delta_mode })),
    open: false,
  };
}
function newOption(kind: OptionKind, partial: Partial<EditOption> = {}): EditOption {
  return {
    uid: uid(), key: '', label: '', kind, role: '', is_required: kind !== 'addon',
    min_value: '', max_value: '', default_value: '', unit_label: '', addon_price: '0', addon_price_mode: 'fixed',
    values: kind === 'select' ? [{ uid: uid(), value: '', price_delta: '0', delta_mode: 'fixed' }] : [],
    open: true, ...partial,
  };
}

/**
 * ProductPricingPanel — «قیمت‌گذاری و گزینه‌ها» برای محصول پارامتری.
 * یک مفهوم برای چاپ بنر (مترمربعی)، پوشاک (رنگ/سایز)، خدمات (ساعتی)، تولیدی.
 * کاربر الگو را انتخاب می‌کند؛ گزینه‌های عددی لازم خودکار پیشنهاد می‌شوند.
 */
export function ProductPricingPanel({ tenantId, product }: Props) {
  const [mode, setMode] = useState<PricingMode>(product.pricing_mode ?? 'fixed');
  const [basePrice, setBasePrice] = useState(product.base_price ?? '0');
  const [unitLabel, setUnitLabel] = useState(product.pricing_unit_label ?? '');
  const [options, setOptions] = useState<EditOption[]>((product.options ?? []).map(fromOption));
  const [prodMode, setProdMode] = useState<'none' | 'on_order' | 'manual'>(product.production_mode ?? 'none');
  const [mtoSource, setMtoSource] = useState<'quantity' | 'base_units'>(product.mto_quantity_source ?? 'quantity');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startTransition] = useTransition();

  const modeDef = MODES.find((m) => m.v === mode)!;
  const dirty = () => setSaved(false);

  // انتخاب الگو: گزینه‌های عددیِ نقش‌دار لازم را خودکار اضافه/حذف می‌کند
  const pickMode = (m: PricingMode) => {
    setMode(m); dirty();
    const def = MODES.find((x) => x.v === m)!;
    if (!unitLabel || MODES.some((x) => x.unit === unitLabel)) setUnitLabel(def.unit);
    setOptions((prev) => {
      const kept = prev.filter((o) => !(o.kind === 'number' && o.role && !def.roles.some((r) => r.role === o.role)));
      const added = def.roles
        .filter((r) => !kept.some((o) => o.kind === 'number' && o.role === r.role))
        .map((r) => newOption('number', { key: r.role, label: `${r.label} (${r.unit})`, role: r.role, unit_label: r.unit, min_value: '0.1', default_value: '1', open: false }));
      return [...added, ...kept];
    });
  };

  const upd = (i: number, patch: Partial<EditOption>) => { setOptions((p) => p.map((o, k) => (k === i ? { ...o, ...patch } : o))); dirty(); };
  const updVal = (i: number, j: number, patch: Partial<EditValue>) => {
    setOptions((p) => p.map((o, k) => (k === i ? { ...o, values: o.values.map((v, m) => (m === j ? { ...v, ...patch } : v)) } : o))); dirty();
  };
  const addVal = (i: number) => upd(i, { values: [...options[i].values, { uid: uid(), value: '', price_delta: '0', delta_mode: 'fixed' }] });
  const delVal = (i: number, j: number) => upd(i, { values: options[i].values.filter((_, m) => m !== j) });
  const del = (i: number) => { setOptions((p) => p.filter((_, k) => k !== i)); dirty(); };

  // پیش‌نمایش زنده: با مقادیر پیش‌فرض/نمونه
  const preview = useMemo(() => {
    const bp = Number(basePrice) || 0;
    let units = 1; const parts: string[] = [];
    const num = (role: OptionRole) => Number(options.find((o) => o.kind === 'number' && o.role === role)?.default_value || 1) || 1;
    if (mode === 'per_area') { const w = num('width'), h = num('height'); units = w * h; parts.push(`${w}×${h} = ${units} ${unitLabel || 'مترمربع'}`); }
    else if (mode === 'per_length') { units = num('length'); parts.push(`${units} ${unitLabel || 'متر'}`); }
    else if (mode === 'per_unit') { units = num('quantity'); parts.push(`${units} ${unitLabel || 'واحد'}`); }
    let total = bp * units;
    for (const o of options) {
      if (o.kind === 'addon') { const a = Number(o.addon_price) || 0; total += o.addon_price_mode === 'per_base' ? a * units : a; parts.push(o.label || 'افزودنی'); }
      if (o.kind === 'select' && o.values[0]?.value) { const a = Number(o.values[0].price_delta) || 0; total += o.values[0].delta_mode === 'per_base' ? a * units : a; parts.push(`${o.label || 'گزینه'}: ${o.values[0].value}`); }
    }
    return { total: Math.round(total), summary: parts.join(' · '), units };
  }, [mode, basePrice, unitLabel, options]);

  const save = () => {
    setError(null);
    const cleaned = options.map((o) => ({ ...o, label: o.label.trim(), key: (o.key || slug(o.label)).trim() })).filter((o) => o.label);
    for (const r of modeDef.roles) {
      if (!cleaned.some((o) => o.kind === 'number' && o.role === r.role)) { setError(`برای این الگو گزینه‌ی «${r.label}» لازم است`); return; }
    }
    const keys = cleaned.map((o) => o.key);
    if (new Set(keys).size !== keys.length) { setError('کلید گزینه‌ها نباید تکراری باشد'); return; }

    startTransition(async () => {
      const p = await updateProductPricingAction(tenantId, product.id, { pricing_mode: mode, base_price: basePrice || '0', pricing_unit_label: unitLabel });
      if (p.status !== 'success') { setError(p.message); return; }
      const payload: ProductOptionInput[] = cleaned.map((o) => ({
        key: o.key, label: o.label, kind: o.kind, role: o.kind === 'number' ? o.role : '', is_required: o.is_required,
        min_value: o.min_value || null, max_value: o.max_value || null, default_value: o.default_value || null,
        unit_label: o.unit_label, addon_price: o.addon_price || '0', addon_price_mode: o.addon_price_mode,
        values: o.kind === 'select' ? o.values.filter((v) => v.value.trim()).map((v) => ({ value: v.value.trim(), price_delta: v.price_delta || '0', delta_mode: v.delta_mode })) : [],
      }));
      const r = await replaceProductOptionsAction(tenantId, product.id, payload);
      if (r.status !== 'success') { setError(r.message); return; }
      setOptions(r.data.map(fromOption));
      const pm = await updateProductionModeAction(tenantId, product.id, {
        production_mode: prodMode,
        mto_quantity_source: mtoSource,
      });
      if (pm.status !== 'success') { setError(pm.message); return; }
      setSaved(true);
    });
  };

  const isParametric = mode !== 'fixed';

  return (
    <div className="mt-6 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border-primary)] flex items-center gap-2">
        <SlidersHorizontal size={18} className="text-[var(--color-brand-600)]" />
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">قیمت‌گذاری و گزینه‌ها</h2>
          <p className="text-xs text-[var(--text-tertiary)]">برای کالای پارامتری (بنر، پارچه، خدمات ساعتی) یا کالای با گزینه (رنگ، سایز، افزودنی)</p>
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* ۱. الگوی قیمت‌گذاری */}
        <section>
          <h3 className="text-sm font-medium text-[var(--text-primary)] mb-3">۱. قیمت چطور حساب می‌شود؟</h3>
          <div role="radiogroup" className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {MODES.map((m) => {
              const Icon = m.icon; const sel = mode === m.v;
              return (
                <button key={m.v} type="button" role="radio" aria-checked={sel} onClick={() => pickMode(m.v)}
                  className={cn('text-start rounded-xl border p-3 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
                    sel ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]' : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]')}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', sel ? 'bg-[var(--color-brand-600)] text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]')}><Icon size={16} /></span>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{m.title}</span>
                  </div>
                  <p className="text-[11px] leading-4 text-[var(--text-tertiary)]">{m.desc}</p>
                </button>
              );
            })}
          </div>

          {isParametric && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">قیمت پایه به ازای هر {unitLabel || modeDef.unit || 'واحد'}</label>
                <Input type="number" dir="ltr" min="0" value={basePrice} onChange={(e) => { setBasePrice(e.target.value); dirty(); }} placeholder="مثلاً 180000" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">نام واحد مبنا (برای نمایش)</label>
                <Input value={unitLabel} onChange={(e) => { setUnitLabel(e.target.value); dirty(); }} placeholder={modeDef.unit} />
              </div>
            </div>
          )}
        </section>

        {/* ۲. گزینه‌ها */}
        <section>
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h3 className="text-sm font-medium text-[var(--text-primary)]">۲. گزینه‌ها {isParametric && <span className="text-xs text-[var(--text-tertiary)] font-normal">(ابعاد لازم خودکار اضافه شده‌اند)</span>}</h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button variant="ghost" size="sm" iconStart={<ListChecks size={13} />} onClick={() => { setOptions((p) => [...p, newOption('select')]); dirty(); }}>انتخابی (رنگ، سایز، جنس)</Button>
              <Button variant="ghost" size="sm" iconStart={<ToggleLeft size={13} />} onClick={() => { setOptions((p) => [...p, newOption('addon')]); dirty(); }}>افزودنی (لمینت، نصب)</Button>
              <Button variant="ghost" size="sm" iconStart={<Hash size={13} />} onClick={() => { setOptions((p) => [...p, newOption('number')]); dirty(); }}>عددی</Button>
            </div>
          </div>

          {options.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] py-6 text-center border border-dashed border-[var(--border-primary)] rounded-lg">
              گزینه‌ای تعریف نشده — کالای ساده با قیمت ثابت
            </p>
          ) : (
            <ul className="space-y-2">
              {options.map((o, i) => {
                const locked = o.kind === 'number' && !!o.role && modeDef.roles.some((r) => r.role === o.role);
                const kindLabel = o.kind === 'select' ? 'انتخابی' : o.kind === 'addon' ? 'افزودنی' : 'عددی';
                return (
                  <li key={o.uid} className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)]/40">
                    <div className="flex items-center gap-2 px-3 py-2">
                      <button type="button" onClick={() => upd(i, { open: !o.open })} className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]" aria-label="باز/بسته">
                        {o.open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-primary)] border border-[var(--border-primary)] text-[var(--text-tertiary)] shrink-0">{kindLabel}</span>
                      <Input value={o.label} onChange={(e) => upd(i, { label: e.target.value })} placeholder={o.kind === 'select' ? 'مثلاً رنگ' : o.kind === 'addon' ? 'مثلاً لمینت' : 'مثلاً عرض (متر)'} className="h-8 flex-1" />
                      {o.kind === 'addon' && (
                        <div className="hidden sm:flex items-center gap-1">
                          <Input type="number" dir="ltr" value={o.addon_price} onChange={(e) => upd(i, { addon_price: e.target.value })} className="h-8 w-28" placeholder="مبلغ" />
                          <select value={o.addon_price_mode} onChange={(e) => upd(i, { addon_price_mode: e.target.value as PriceDeltaMode })} className="h-8 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1">
                            <option value="fixed">ثابت</option>
                            <option value="per_base">هر {unitLabel || modeDef.unit || 'واحد'}</option>
                          </select>
                        </div>
                      )}
                      {!locked && (
                        <button type="button" onClick={() => del(i)} className="p-1 text-[var(--danger)] hover:opacity-70" aria-label="حذف"><Trash2 size={14} /></button>
                      )}
                    </div>

                    {o.open && (
                      <div className="px-3 pb-3 pt-1 border-t border-[var(--border-primary)] space-y-3">
                        {o.kind === 'number' && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div><label className="block text-[11px] text-[var(--text-tertiary)] mb-1">واحد</label><Input value={o.unit_label} onChange={(e) => upd(i, { unit_label: e.target.value })} className="h-8" placeholder="متر" /></div>
                            <div><label className="block text-[11px] text-[var(--text-tertiary)] mb-1">حداقل</label><Input type="number" dir="ltr" value={o.min_value} onChange={(e) => upd(i, { min_value: e.target.value })} className="h-8" /></div>
                            <div><label className="block text-[11px] text-[var(--text-tertiary)] mb-1">حداکثر</label><Input type="number" dir="ltr" value={o.max_value} onChange={(e) => upd(i, { max_value: e.target.value })} className="h-8" /></div>
                            <div><label className="block text-[11px] text-[var(--text-tertiary)] mb-1">پیش‌فرض</label><Input type="number" dir="ltr" value={o.default_value} onChange={(e) => upd(i, { default_value: e.target.value })} className="h-8" /></div>
                            {locked && <p className="col-span-full text-[11px] text-[var(--text-tertiary)] flex items-center gap-1"><Sparkles size={11} /> این گزینه برای الگوی «{modeDef.title}» لازم است و در فرمول قیمت استفاده می‌شود.</p>}
                          </div>
                        )}
                        {o.kind === 'addon' && (
                          <div className="flex sm:hidden items-center gap-1">
                            <Input type="number" dir="ltr" value={o.addon_price} onChange={(e) => upd(i, { addon_price: e.target.value })} className="h-8 flex-1" placeholder="مبلغ" />
                            <select value={o.addon_price_mode} onChange={(e) => upd(i, { addon_price_mode: e.target.value as PriceDeltaMode })} className="h-8 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1">
                              <option value="fixed">ثابت</option><option value="per_base">هر واحد مبنا</option>
                            </select>
                          </div>
                        )}
                        {o.kind === 'select' && (
                          <div className="space-y-1.5">
                            <div className="grid grid-cols-[1fr_7rem_6rem_1.5rem] gap-1 text-[11px] text-[var(--text-tertiary)] px-1"><span>مقدار</span><span>اضافه‌بها</span><span>نوع</span><span /></div>
                            {o.values.map((v, j) => (
                              <div key={v.uid} className="grid grid-cols-[1fr_7rem_6rem_1.5rem] gap-1 items-center">
                                <Input value={v.value} onChange={(e) => updVal(i, j, { value: e.target.value })} className="h-8" placeholder="مثلاً قرمز" />
                                <Input type="number" dir="ltr" value={v.price_delta} onChange={(e) => updVal(i, j, { price_delta: e.target.value })} className="h-8" />
                                <select value={v.delta_mode} onChange={(e) => updVal(i, j, { delta_mode: e.target.value as PriceDeltaMode })} className="h-8 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1">
                                  <option value="fixed">ثابت</option><option value="per_base">هر واحد</option>
                                </select>
                                <button type="button" onClick={() => delVal(i, j)} className="text-[var(--danger)] hover:opacity-70" aria-label="حذف مقدار"><Trash2 size={13} /></button>
                              </div>
                            ))}
                            <Button variant="ghost" size="sm" iconStart={<Plus size={12} />} onClick={() => addVal(i)}>افزودن مقدار</Button>
                          </div>
                        )}
                        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                          <input type="checkbox" checked={o.is_required} onChange={(e) => upd(i, { is_required: e.target.checked })} className="w-3.5 h-3.5" />
                          اجباری (کاربر حتماً باید انتخاب/وارد کند)
                        </label>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ۳. ساخت بر اساس سفارش */}
        <section>
          <h3 className="text-sm font-medium text-[var(--text-primary)] mb-1">۳. این کالا چطور تأمین می‌شود؟</h3>
          <p className="text-xs text-[var(--text-tertiary)] mb-3">برای کالای تولیدی یا سفارشی (بنر، مبل، محصول کارگاهی)</p>
          <div role="radiogroup" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {([
              { v: 'none' as const, title: 'از موجودی انبار', desc: 'کالای آماده — فروش مستقیم از موجودی' },
              { v: 'on_order' as const, title: 'تولید با هر سفارش', desc: 'با تأیید فاکتور، سفارش تولید خودکار ساخته می‌شود' },
              { v: 'manual' as const, title: 'تولیدی، دستی', desc: 'سفارش تولید را خودم ثبت می‌کنم' },
            ]).map((o) => {
              const sel = prodMode === o.v;
              return (
                <button key={o.v} type="button" role="radio" aria-checked={sel}
                  onClick={() => { setProdMode(o.v); dirty(); }}
                  className={cn('text-start rounded-xl border p-3 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
                    sel ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]' : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]')}>
                  <div className="flex items-center gap-2 mb-1">
                    <Factory size={15} className={sel ? 'text-[var(--color-brand-600)]' : 'text-[var(--text-tertiary)]'} />
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{o.title}</span>
                  </div>
                  <p className="text-[11px] leading-4 text-[var(--text-tertiary)]">{o.desc}</p>
                </button>
              );
            })}
          </div>

          {prodMode === 'on_order' && (
            <div className="mt-3 rounded-lg border border-dashed border-[var(--border-primary)] bg-[var(--bg-secondary)]/40 p-3">
              <label className="block text-xs text-[var(--text-secondary)] mb-2">مقدار سفارش تولید بر چه مبنایی باشد؟</label>
              <div className="flex flex-wrap gap-2">
                {([
                  { v: 'quantity' as const, label: 'تعداد ردیف فاکتور', hint: 'مثلاً ۳ عدد → تولید ۳ عدد' },
                  { v: 'base_units' as const, label: `مبنای ${unitLabel || modeDef.unit || 'واحد'}`, hint: 'مثلاً بنر ۲×۳ → تولید ۶ مترمربع' },
                ]).map((o) => (
                  <button key={o.v} type="button" onClick={() => { setMtoSource(o.v); dirty(); }} aria-pressed={mtoSource === o.v}
                    className={cn('rounded-lg border px-3 py-2 text-start transition-colors',
                      mtoSource === o.v ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white' : 'border-[var(--border-primary)] bg-[var(--bg-primary)]')}>
                    <span className="block text-xs font-medium">{o.label}</span>
                    <span className={cn('block text-[10px]', mtoSource === o.v ? 'text-white/75' : 'text-[var(--text-tertiary)]')}>{o.hint}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-[var(--text-tertiary)] flex items-center gap-1">
                <Sparkles size={11} /> برای این کالا باید یک فرمول ساخت (BOM) پیش‌فرض تعریف شده باشد — در ماژول تولید.
              </p>
            </div>
          )}
        </section>

        {/* ۴. پیش‌نمایش */}
        {(isParametric || options.length > 0) && (
          <section className="rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-primary)] p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--text-tertiary)] mb-0.5">پیش‌نمایش با مقادیر پیش‌فرض</p>
              <p className="text-sm text-[var(--text-secondary)] truncate">{preview.summary || 'بدون گزینه'}</p>
            </div>
            <div className="text-end shrink-0">
              <p className="text-[11px] text-[var(--text-tertiary)]">قیمت هر واحد</p>
              <p className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">{formatNumber(preview.total)}</p>
            </div>
          </section>
        )}

        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}

        <div className="flex justify-end">
          <Button onClick={save} loading={saving} iconStart={saved ? <Check size={15} /> : <Save size={15} />}>
            {saved ? 'ذخیره شد' : 'ذخیره قیمت‌گذاری و گزینه‌ها'}
          </Button>
        </div>
      </div>
    </div>
  );
}
